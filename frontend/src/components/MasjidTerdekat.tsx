"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Compass,
  ExternalLink,
  Heart,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';

interface Coords {
  lat: number;
  lng: number;
  label: string;
}

interface MosquePlace {
  id: string;
  name: string;
  type: 'masjid' | 'musholla';
  lat: number;
  lng: number;
  address: string;
  distanceMeters: number;
  direction: string;
}

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
}

interface NominatimItem {
  display_name: string;
  lat: string;
  lon: string;
}

const DEFAULT_COORDS: Coords = {
  lat: -6.17017,
  lng: 106.83139,
  label: 'Jakarta Pusat (Default)',
};

const FAVORITES_STORAGE_KEY = 'alhikmah_masjid_favorites';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

function getFavoritesSnapshot(): string {
  if (typeof window === 'undefined') return '[]';
  try {
    return localStorage.getItem(FAVORITES_STORAGE_KEY) || '[]';
  } catch {
    return '[]';
  }
}

function getServerFavoritesSnapshot(): string {
  return '[]';
}

function subscribeFavorites(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('alhikmah-masjid-favorites-change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('alhikmah-masjid-favorites-change', callback);
  };
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function bearingDirection(lat1: number, lon1: number, lat2: number, lon2: number): string {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  const brng = (toDeg(Math.atan2(y, x)) + 360) % 360;
  const dirs = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];
  return dirs[Math.round(brng / 45) % 8];
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

function buildAddress(tags: Record<string, string>): string {
  const parts = [
    tags['addr:street'],
    tags['addr:housenumber'],
    tags['addr:suburb'] || tags['addr:village'] || tags['addr:neighbourhood'],
    tags['addr:city'] || tags['addr:town'],
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Alamat belum tercatat di OpenStreetMap';
}

export default function MasjidTerdekat() {
  const [coords, setCoords] = useState<Coords>(DEFAULT_COORDS);
  const [radius, setRadius] = useState<number>(2000);
  const [typeFilter, setTypeFilter] = useState<'all' | 'masjid' | 'musholla' | 'favorites'>('all');
  const [keywordFilter, setKeywordFilter] = useState('');
  const [cityQuery, setCityQuery] = useState('');
  const [mosques, setMosques] = useState<MosquePlace[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [gpsStatus, setGpsStatus] = useState<'detecting' | 'gps' | 'manual' | 'fallback'>('detecting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const favoritesRaw = useSyncExternalStore(
    subscribeFavorites,
    getFavoritesSnapshot,
    getServerFavoritesSnapshot
  );

  const favorites = useMemo<MosquePlace[]>(() => {
    try {
      const parsed = JSON.parse(favoritesRaw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [favoritesRaw]);

  const toggleFavorite = (place: MosquePlace) => {
    const exists = favorites.some((f) => f.id === place.id);
    const next = exists ? favorites.filter((f) => f.id !== place.id) : [place, ...favorites];
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('alhikmah-masjid-favorites-change'));
    } catch {
      // Ignore storage errors
    }
  };

  const fetchNearbyMosques = useCallback(async (target: Coords, searchRadius: number) => {
    setLoading(true);
    setErrorMsg(null);

    const query = `[out:json][timeout:15];(node["amenity"="place_of_worship"]["religion"="muslim"](around:${searchRadius},${target.lat},${target.lng});way["amenity"="place_of_worship"]["religion"="muslim"](around:${searchRadius},${target.lat},${target.lng});relation["amenity"="place_of_worship"]["religion"="muslim"](around:${searchRadius},${target.lat},${target.lng}););out center tags;`;

    let data: OverpassResponse | null = null;
    for (const endpoint of OVERPASS_ENDPOINTS) {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
          body: `data=${encodeURIComponent(query)}`,
        });
        if (!res.ok) continue;
        data = (await res.json()) as OverpassResponse;
        if (data && Array.isArray(data.elements)) break;
      } catch {
        // Try next mirror
      }
    }

    if (!data || !Array.isArray(data.elements)) {
      setErrorMsg(
        'Server peta OpenStreetMap sedang sibuk. Anda bisa mencoba muat ulang atau langsung buka Google Maps di bawah.'
      );
      setLoading(false);
      return;
    }

    const seen = new Set<string>();
    const parsed: MosquePlace[] = [];

    for (const el of data.elements) {
      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      if (typeof lat !== 'number' || typeof lng !== 'number') continue;

      const tags = el.tags || {};
      const rawName = tags.name || tags['name:id'] || 'Masjid / Musholla Tanpa Nama';
      const dedupeKey = `${rawName.toLowerCase()}_${lat.toFixed(4)}_${lng.toFixed(4)}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const lower = rawName.toLowerCase();
      const isMusholla =
        lower.includes('musholla') ||
        lower.includes('mushola') ||
        lower.includes('musala') ||
        lower.includes('surau') ||
        lower.includes('langgar');

      parsed.push({
        id: `${el.type}-${el.id}`,
        name: rawName,
        type: isMusholla ? 'musholla' : 'masjid',
        lat,
        lng,
        address: buildAddress(tags),
        distanceMeters: haversineMeters(target.lat, target.lng, lat, lng),
        direction: bearingDirection(target.lat, target.lng, lat, lng),
      });
    }

    parsed.sort((a, b) => a.distanceMeters - b.distanceMeters);
    setMosques(parsed);
    setSelectedId(parsed[0]?.id ?? null);
    setLoading(false);
  }, []);

  const detectGpsLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsStatus('fallback');
      void fetchNearbyMosques(DEFAULT_COORDS, radius);
      return;
    }

    setGpsStatus('detecting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords: Coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: `Lokasi GPS Anda (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
        };
        setCoords(nextCoords);
        setGpsStatus('gps');
        void fetchNearbyMosques(nextCoords, radius);
      },
      () => {
        setGpsStatus('fallback');
        void fetchNearbyMosques(DEFAULT_COORDS, radius);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [fetchNearbyMosques, radius]);

  useEffect(() => {
    let cancelled = false;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      void Promise.resolve().then(() => {
        if (!cancelled) {
          setGpsStatus('fallback');
          void fetchNearbyMosques(DEFAULT_COORDS, 2000);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (cancelled) return;
        const nextCoords: Coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: `Lokasi GPS Anda (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
        };
        setCoords(nextCoords);
        setGpsStatus('gps');
        void fetchNearbyMosques(nextCoords, 2000);
      },
      () => {
        if (cancelled) return;
        setGpsStatus('fallback');
        void fetchNearbyMosques(DEFAULT_COORDS, 2000);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );

    return () => {
      cancelled = true;
    };
  }, [fetchNearbyMosques]);

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = cityQuery.trim();
    if (!q) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
      );
      const items = (await res.json()) as NominatimItem[];
      if (!Array.isArray(items) || items.length === 0) {
        setErrorMsg(`Lokasi "${q}" tidak ditemukan. Coba nama kota/kecamatan yang lebih spesifik.`);
        setLoading(false);
        return;
      }
      const first = items[0];
      const nextCoords: Coords = {
        lat: parseFloat(first.lat),
        lng: parseFloat(first.lon),
        label: first.display_name.split(',').slice(0, 2).join(', '),
      };
      setCoords(nextCoords);
      setGpsStatus('manual');
      await fetchNearbyMosques(nextCoords, radius);
    } catch {
      setErrorMsg('Gagal mencari lokasi kota. Periksa koneksi internet Anda.');
      setLoading(false);
    }
  };

  const handleRadiusChange = (nextRadius: number) => {
    setRadius(nextRadius);
    void fetchNearbyMosques(coords, nextRadius);
  };

  const displayedList = useMemo(() => {
    const source = typeFilter === 'favorites' ? favorites : mosques;
    const q = keywordFilter.trim().toLowerCase();

    return source.filter((item) => {
      if (typeFilter === 'masjid' && item.type !== 'masjid') return false;
      if (typeFilter === 'musholla' && item.type !== 'musholla') return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.address.toLowerCase().includes(q);
    });
  }, [mosques, favorites, typeFilter, keywordFilter]);

  const activePlace = useMemo(() => {
    if (!selectedId) return displayedList[0] ?? null;
    return displayedList.find((m) => m.id === selectedId) ?? displayedList[0] ?? null;
  }, [displayedList, selectedId]);

  const mapLat = activePlace?.lat ?? coords.lat;
  const mapLng = activePlace?.lng ?? coords.lng;
  const bboxDelta = 0.008;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${mapLng - bboxDelta}%2C${mapLat - bboxDelta}%2C${mapLng + bboxDelta}%2C${mapLat + bboxDelta}&layer=mapnik&marker=${mapLat}%2C${mapLng}`;
  const googleMapsSearchUrl = `https://www.google.com/maps/search/masjid/@${coords.lat},${coords.lng},15z`;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <Link
        href="/belajar"
        className="inline-flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Pusat Belajar
      </Link>

      {/* Hero Header */}
      <header className="rounded-3xl bg-linear-to-br from-emerald-800 to-teal-950 text-white p-7 sm:p-8 space-y-3 shadow-sm">
        <p className="text-xs uppercase tracking-widest text-emerald-200 font-semibold">
          Al-Hikmah • Ibadah &amp; Lokasi
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold">Pencari Masjid &amp; Musholla Terdekat</h1>
        <p className="text-emerald-100 text-sm max-w-2xl leading-relaxed">
          Temukan lokasi masjid dan musholla terdekat dari posisi GPS Anda atau berdasarkan nama
          kota/daerah, lengkap dengan jarak, arah mata angin, pratinjau peta, dan rute navigasi.
        </p>
      </header>

      {/* Location Controls */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <MapPin className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Titik Pencarian Aktif ({gpsStatus === 'gps' ? 'GPS' : gpsStatus === 'manual' ? 'Manual' : gpsStatus === 'detecting' ? 'Mendeteksi...' : 'Default'})
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white">{coords.label}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={detectGpsLocation}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              Gunakan GPS Saya
            </button>
            <button
              type="button"
              onClick={() => void fetchNearbyMosques(coords, radius)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Muat Ulang
            </button>
            <a
              href={googleMapsSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-semibold hover:bg-sky-100 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Google Maps
            </a>
          </div>
        </div>

        {/* Manual City Search + Radius */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <form onSubmit={handleCitySearch} className="md:col-span-7 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Cari kota/kecamatan (mis. Malioboro Yogyakarta, Dago Bandung)..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !cityQuery.trim()}
              className="px-4 py-2 rounded-xl bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              Cari Area
            </button>
          </form>

          <div className="md:col-span-5 flex items-center justify-start md:justify-end gap-1.5 flex-wrap">
            <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Radius:</span>
            {[1000, 2000, 5000, 10000].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleRadiusChange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  radius === r
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {r / 1000} km
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Filter Results */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTypeFilter('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              typeFilter === 'all'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            Semua ({mosques.length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('masjid')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              typeFilter === 'masjid'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            Masjid ({mosques.filter((m) => m.type === 'masjid').length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('musholla')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              typeFilter === 'musholla'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            Musholla ({mosques.filter((m) => m.type === 'musholla').length})
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('favorites')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              typeFilter === 'favorites'
                ? 'bg-amber-600 border-amber-600 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            Favorit ({favorites.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={keywordFilter}
            onChange={(e) => setKeywordFilter(e.target.value)}
            placeholder="Saring nama masjid..."
            className="w-full pl-8 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {keywordFilter && (
            <button
              type="button"
              onClick={() => setKeywordFilter('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Hapus filter nama"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {errorMsg && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-800 dark:text-amber-200">
          {errorMsg}
        </div>
      )}

      {/* Map + List Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* List */}
        <div className="lg:col-span-7 space-y-3">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
              <p className="text-sm">Mencari masjid &amp; musholla terdekat...</p>
            </div>
          ) : displayedList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {typeFilter === 'favorites'
                  ? 'Belum ada masjid favorit tersimpan.'
                  : 'Tidak ditemukan masjid/musholla dalam radius ini.'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {typeFilter === 'favorites'
                  ? 'Klik ikon hati pada daftar masjid untuk menyimpannya.'
                  : 'Coba perbesar radius ke 5 km atau 10 km, atau buka Google Maps.'}
              </p>
            </div>
          ) : (
            displayedList.map((place) => {
              const isSelected = activePlace?.id === place.id;
              const isFav = favorites.some((f) => f.id === place.id);
              const gmapsDirUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;

              return (
                <article
                  key={place.id}
                  onClick={() => setSelectedId(place.id)}
                  className={`rounded-2xl border p-4 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                          {place.name}
                        </h2>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            place.type === 'masjid'
                              ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                              : 'bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300'
                          }`}
                        >
                          {place.type === 'masjid' ? 'Masjid' : 'Musholla'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{place.address}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {formatDistance(place.distanceMeters)}
                      </p>
                      <p className="text-[11px] text-slate-400">Arah {place.direction}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 dark:border-slate-800">
                    <a
                      href={gmapsDirUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      Petunjuk Arah (Google Maps)
                    </a>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(place);
                      }}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isFav
                          ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600'
                          : 'text-slate-400 hover:text-rose-600'
                      }`}
                      title={isFav ? 'Hapus dari favorit' : 'Simpan masjid favorit'}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Map Preview + Adab Card */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs sticky top-20">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                {activePlace ? activePlace.name : 'Pratinjau Peta'}
              </span>
              <a
                href={`https://www.openstreetmap.org/?mlat=${mapLat}&mlon=${mapLng}#map=17/${mapLat}/${mapLng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline shrink-0"
              >
                Buka Peta Penuh
              </a>
            </div>
            <iframe
              title="Peta Lokasi Masjid Terdekat"
              src={osmEmbedUrl}
              className="w-full h-72 border-0"
              loading="lazy"
            />
            <div className="p-4 bg-emerald-50/60 dark:bg-emerald-950/20 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
              <p className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Keutamaan Melangkah ke Masjid
              </p>
              <p className="leading-relaxed">
                “Barangsiapa bersuci di rumahnya lalu berjalan ke salah satu rumah Allah (masjid)
                untuk menunaikan shalat wajib, maka setiap langkahnya menghapus satu kesalahan dan
                langkah lainnya mengangkat satu derajat.” (HR. Muslim no. 666).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
