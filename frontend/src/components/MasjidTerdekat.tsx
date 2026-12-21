"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Camera,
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
  imageUrl?: string;
}

const photoCache = new Map<string, string | null>();

function MosquePhotoBanner({
  name,
  type,
  initialUrl,
  autoLookup,
}: {
  name: string;
  type: 'masjid' | 'musholla';
  initialUrl?: string;
  autoLookup: boolean;
}) {
  const [fetchedUrl, setFetchedUrl] = useState<string | null>(() => {
    const cached = photoCache.get(name);
    return cached !== undefined ? cached : null;
  });
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (initialUrl || !autoLookup || photoCache.has(name)) return;

    let cancelled = false;
    void fetch(`/api/masjid-terdekat?photoName=${encodeURIComponent(name)}`)
      .then((res) => (res.ok ? res.json() : { imageUrl: null }))
      .then((data: { imageUrl?: string | null }) => {
        const url = data.imageUrl ?? null;
        photoCache.set(name, url);
        if (!cancelled && url) {
          setFetchedUrl(url);
        }
      })
      .catch(() => {
        photoCache.set(name, null);
      });

    return () => {
      cancelled = true;
    };
  }, [name, initialUrl, autoLookup]);

  const effectiveUrl = initialUrl || fetchedUrl;
  const imgFailed = Boolean(effectiveUrl && failedUrl === effectiveUrl);

  if (effectiveUrl && !imgFailed) {
    return (
      <div className="relative h-40 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={effectiveUrl}
          alt={name}
          loading="lazy"
          onError={() => setFailedUrl(effectiveUrl)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/55 text-[10px] text-white backdrop-blur-xs">
          Wikimedia / OSM
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative h-28 w-full overflow-hidden flex items-center justify-center ${
        type === 'masjid'
          ? 'bg-linear-to-br from-emerald-800 via-emerald-900 to-teal-950'
          : 'bg-linear-to-br from-teal-800 via-teal-900 to-slate-900'
      }`}
    >
      <svg
        viewBox="0 0 120 70"
        className="w-24 h-14 text-emerald-200/35"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M60 6c-3 6-10 10-14 16-3 5-3 10-3 14h34c0-4 0-9-3-14-4-6-11-10-14-16z" />
        <rect x="22" y="28" width="8" height="34" rx="1" />
        <path d="M26 18l-4 10h8l-4-10z" />
        <rect x="90" y="28" width="8" height="34" rx="1" />
        <path d="M94 18l-4 10h8l-4-10z" />
        <rect x="34" y="36" width="52" height="26" rx="2" />
        <path d="M55 62V49a5 5 0 0 1 10 0v13H55z" fill="#064e3b" />
      </svg>
    </div>
  );
}

const DEFAULT_COORDS: Coords = {
  lat: -6.17017,
  lng: 106.83139,
  label: 'Jakarta Pusat (Default)',
};

const FAVORITES_STORAGE_KEY = 'alhikmah_masjid_favorites';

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

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export default function MasjidTerdekat() {
  const [coords, setCoords] = useState<Coords>(DEFAULT_COORDS);
  const [radius, setRadius] = useState<number>(2000);
  const [typeFilter, setTypeFilter] = useState<'all' | 'masjid' | 'musholla' | 'favorites'>('all');
  const [sortOrder, setSortOrder] = useState<'nearest' | 'farthest'>('nearest');
  const [keywordFilter, setKeywordFilter] = useState('');
  const [cityQuery, setCityQuery] = useState('');
  const [mosques, setMosques] = useState<MosquePlace[]>([]);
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

    try {
      const res = await fetch(
        `/api/masjid-terdekat?lat=${encodeURIComponent(target.lat)}&lng=${encodeURIComponent(target.lng)}&radius=${encodeURIComponent(searchRadius)}`
      );
      if (!res.ok) {
        throw new Error('Request failed');
      }
      const data = (await res.json()) as { items?: MosquePlace[] };
      setMosques(Array.isArray(data.items) ? data.items : []);
    } catch {
      setErrorMsg('Gagal memuat daftar masjid. Coba muat ulang atau perluas radius pencarian.');
    } finally {
      setLoading(false);
    }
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

  const searchCityArea = async (areaName: string) => {
    const q = areaName.trim();
    if (!q) return;

    setCityQuery(q);
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/masjid-terdekat?city=${encodeURIComponent(q)}`);
      if (!res.ok) {
        setErrorMsg(`Lokasi "${q}" tidak ditemukan. Coba nama kota/kecamatan yang lebih spesifik.`);
        setLoading(false);
        return;
      }
      const data = (await res.json()) as { location?: Coords };
      if (!data.location) {
        setErrorMsg(`Lokasi "${q}" tidak ditemukan.`);
        setLoading(false);
        return;
      }
      setCoords(data.location);
      setGpsStatus('manual');
      await fetchNearbyMosques(data.location, radius);
    } catch {
      setErrorMsg('Gagal mencari lokasi kota. Periksa koneksi internet Anda.');
      setLoading(false);
    }
  };

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await searchCityArea(cityQuery);
  };

  const handleRadiusChange = (nextRadius: number) => {
    setRadius(nextRadius);
    void fetchNearbyMosques(coords, nextRadius);
  };

  const displayedList = useMemo(() => {
    const source = typeFilter === 'favorites' ? favorites : mosques;
    const q = keywordFilter.trim().toLowerCase();

    const filtered = source.filter((item) => {
      if (typeFilter === 'masjid' && item.type !== 'masjid') return false;
      if (typeFilter === 'musholla' && item.type !== 'musholla') return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.address.toLowerCase().includes(q);
    });

    return [...filtered].sort((a, b) =>
      sortOrder === 'nearest'
        ? a.distanceMeters - b.distanceMeters
        : b.distanceMeters - a.distanceMeters
    );
  }, [mosques, favorites, typeFilter, keywordFilter, sortOrder]);

  const closestPlace = useMemo(() => {
    if (displayedList.length === 0) return null;
    return displayedList.reduce((min, cur) =>
      cur.distanceMeters < min.distanceMeters ? cur : min
    );
  }, [displayedList]);

  const farthestPlace = useMemo(() => {
    if (displayedList.length === 0) return null;
    return displayedList.reduce((max, cur) =>
      cur.distanceMeters > max.distanceMeters ? cur : max
    );
  }, [displayedList]);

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
          Daftar kartu masjid dan musholla terdekat dari posisi GPS Anda atau berdasarkan nama
          kota/daerah, lengkap dengan jarak, arah mata angin, dan tombol rute navigasi.
        </p>
      </header>

      {/* Location Controls */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <MapPin className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Titik Pencarian Aktif (
                {gpsStatus === 'gps'
                  ? 'GPS'
                  : gpsStatus === 'manual'
                    ? 'Manual'
                    : gpsStatus === 'detecting'
                      ? 'Mendeteksi...'
                      : 'Default'}
                )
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
              Buka Google Maps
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

        {/* Quick Pick Areas */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-500 dark:text-slate-400 mr-1">Pilih Cepat:</span>
          {['Yogyakarta', 'Sleman DIY', 'Bantul DIY', 'Jakarta Pusat', 'Bandung', 'Surabaya'].map(
            (area) => (
              <button
                key={area}
                type="button"
                onClick={() => void searchCityArea(area)}
                disabled={loading}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer"
              >
                {area}
              </button>
            )
          )}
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSortOrder((s) => (s === 'nearest' ? 'farthest' : 'nearest'))}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition-colors cursor-pointer"
          >
            Urutan: {sortOrder === 'nearest' ? 'Terdekat → Terjauh' : 'Terjauh → Terdekat'}
          </button>

          <div className="relative w-full sm:w-60">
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
        </div>
      </section>

      {!loading && displayedList.length > 0 && closestPlace && farthestPlace && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-xs text-emerald-900 dark:text-emerald-200 flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            Ditemukan <strong>{displayedList.length}</strong> lokasi
          </span>
          <span>
            • Terdekat: <strong>{closestPlace.name}</strong> ({formatDistance(closestPlace.distanceMeters)})
          </span>
          {displayedList.length > 1 && (
            <span>
              • Terjauh: <strong>{farthestPlace.name}</strong> ({formatDistance(farthestPlace.distanceMeters)})
            </span>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-800 dark:text-amber-200">
          {errorMsg}
        </div>
      )}

      {/* Cards Grid */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
          <p className="text-sm">Mencari daftar masjid &amp; musholla terdekat...</p>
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
              ? 'Klik ikon hati pada kartu masjid untuk menyimpannya.'
              : 'Coba perbesar radius ke 5 km atau 10 km, atau tekan Muat Ulang.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedList.map((place, idx) => {
            const isFav = favorites.some((f) => f.id === place.id);
            const gmapsDirUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;
            const gmapsPhotoUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name)}@${place.lat},${place.lng}`;
            const rankNumber = sortOrder === 'nearest' ? idx + 1 : displayedList.length - idx;

            return (
              <article
                key={place.id}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between shadow-xs hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
              >
                <MosquePhotoBanner
                  name={place.name}
                  type={place.type}
                  initialUrl={place.imageUrl}
                  autoLookup={idx < 16}
                />

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          #{rankNumber}
                        </span>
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
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {place.address}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {formatDistance(place.distanceMeters)}
                      </p>
                      <p className="text-[11px] text-slate-400">Arah {place.direction}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <a
                        href={gmapsDirUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Petunjuk Arah
                      </a>
                      <a
                        href={gmapsPhotoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 hover:underline"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Foto Maps
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(place)}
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
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Hadits Footer Card */}
      <section className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/25 p-5 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
        <p className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          Keutamaan Melangkah ke Masjid
        </p>
        <p className="leading-relaxed">
          “Barangsiapa bersuci di rumahnya lalu berjalan ke salah satu rumah Allah (masjid) untuk
          menunaikan shalat wajib, maka setiap langkahnya menghapus satu kesalahan dan langkah
          lainnya mengangkat satu derajat.” (HR. Muslim no. 666).
        </p>
      </section>
    </div>
  );
}
