import { NextRequest, NextResponse } from 'next/server';

interface MosqueApiItem {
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

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    state?: string;
    osm_value?: string;
  };
}

interface NominatimPlace {
  place_id: number;
  osm_id?: number;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
}

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

const USER_AGENT = 'AlHikmahAI/1.0 (https://github.com/AmirulJusticia0507/AI_LLM_Quran_Hadits)';

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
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
  const dirs = [
    'Utara',
    'Timur Laut',
    'Timur',
    'Tenggara',
    'Selatan',
    'Barat Daya',
    'Barat',
    'Barat Laut',
  ];
  return dirs[Math.round(brng / 45) % 8];
}

function detectType(name: string): 'masjid' | 'musholla' {
  const lower = name.toLowerCase();
  if (
    lower.includes('musholla') ||
    lower.includes('mushola') ||
    lower.includes('musala') ||
    lower.includes('surau') ||
    lower.includes('langgar')
  ) {
    return 'musholla';
  }
  return 'masjid';
}

function buildOverpassAddress(tags: Record<string, string>): string {
  const parts = [
    tags['addr:street'],
    tags['addr:housenumber'],
    tags['addr:suburb'] || tags['addr:village'] || tags['addr:neighbourhood'],
    tags['addr:city'] || tags['addr:town'],
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Alamat belum tercatat di OpenStreetMap';
}

function extractOsmImage(tags: Record<string, string>): string | undefined {
  const rawImg = tags.image?.trim();
  if (rawImg && /^https?:\/\/.+\.(jpg|jpeg|png|webp)/i.test(rawImg)) {
    return rawImg;
  }
  const commons = tags.wikimedia_commons?.trim();
  if (commons) {
    const fileName = commons.replace(/^File:/i, '').trim();
    if (fileName && /\.(jpg|jpeg|png|webp)$/i.test(fileName)) {
      return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(fileName)}?width=640`;
    }
  }
  return undefined;
}

async function lookupMosquePhoto(name: string): Promise<string | null> {
  const cleanName = name.trim();
  if (!cleanName || cleanName.toLowerCase().includes('tanpa nama')) return null;

  // 1. Try Indonesian Wikipedia pageimages
  try {
    const wpUrl = `https://id.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(cleanName)}&gsrlimit=2&prop=pageimages&pithumbsize=640&format=json`;
    const wpRes = await fetch(wpUrl, { headers: { 'User-Agent': USER_AGENT } });
    if (wpRes.ok) {
      const wpData = (await wpRes.json()) as {
        query?: { pages?: Record<string, { title?: string; thumbnail?: { source?: string } }> };
      };
      const pages = Object.values(wpData.query?.pages || {});
      for (const page of pages) {
        const title = (page.title || '').toLowerCase();
        if (
          page.thumbnail?.source &&
          (title.includes('masjid') || title.includes('musholla') || title.includes('musala'))
        ) {
          return page.thumbnail.source;
        }
      }
    }
  } catch {
    // Ignore Wikipedia error
  }

  // 2. Fallback to Wikimedia Commons file search
  try {
    const cmUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(cleanName)}&gsrlimit=5&prop=imageinfo&iiprop=url&iiurlwidth=640&format=json`;
    const cmRes = await fetch(cmUrl, { headers: { 'User-Agent': USER_AGENT } });
    if (cmRes.ok) {
      const cmData = (await cmRes.json()) as {
        query?: {
          pages?: Record<
            string,
            { title?: string; imageinfo?: Array<{ thumburl?: string; url?: string }> }
          >;
        };
      };
      const pages = Object.values(cmData.query?.pages || {});
      for (const page of pages) {
        const title = (page.title || '').toLowerCase();
        if (!/\.(jpg|jpeg|png|webp)$/i.test(title)) continue;
        const url = page.imageinfo?.[0]?.thumburl || page.imageinfo?.[0]?.url;
        if (url) return url;
      }
    }
  } catch {
    // Ignore Wikimedia Commons error
  }

  return null;
}

async function fetchFromOverpass(
  lat: number,
  lng: number,
  radius: number
): Promise<MosqueApiItem[] | null> {
  const query = `[out:json][timeout:14];nwr["amenity"="place_of_worship"]["religion"="muslim"](around:${radius},${lat},${lng});out center tags 200;`;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'User-Agent': USER_AGENT,
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) continue;

      const data = (await res.json()) as { elements?: OverpassElement[] };
      if (!Array.isArray(data.elements)) continue;

      const seen = new Set<string>();
      const items: MosqueApiItem[] = [];
      for (const el of data.elements) {
        const elLat = el.lat ?? el.center?.lat;
        const elLng = el.lon ?? el.center?.lon;
        if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;

        const tags = el.tags || {};
        const name = tags.name || tags['name:id'] || 'Masjid / Musholla';
        const dedupeKey = `${name.toLowerCase()}_${elLat.toFixed(4)}_${elLng.toFixed(4)}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);

        items.push({
          id: `${el.type}-${el.id}`,
          name,
          type: detectType(name),
          lat: elLat,
          lng: elLng,
          address: buildOverpassAddress(tags),
          distanceMeters: haversineMeters(lat, lng, elLat, elLng),
          direction: bearingDirection(lat, lng, elLat, elLng),
          imageUrl: extractOsmImage(tags),
        });
      }
      return items.sort((a, b) => a.distanceMeters - b.distanceMeters);
    } catch {
      // Try next Overpass mirror
    }
  }
  return null;
}

async function fetchFromPhoton(
  lat: number,
  lng: number,
  radius: number
): Promise<MosqueApiItem[] | null> {
  try {
    const queries = ['masjid', 'musholla'];
    const allFeatures: PhotonFeature[] = [];

    await Promise.all(
      queries.map(async (q) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 7000);
        try {
          const url = `https://photon.komoot.io/api/?q=${q}&lat=${lat}&lon=${lng}&limit=50`;
          const res = await fetch(url, {
            headers: { 'User-Agent': USER_AGENT },
            signal: controller.signal,
          });
          if (!res.ok) return;
          const json = (await res.json()) as { features?: PhotonFeature[] };
          if (Array.isArray(json.features)) {
            allFeatures.push(...json.features);
          }
        } finally {
          clearTimeout(timer);
        }
      })
    );

    if (allFeatures.length === 0) return null;

    const seen = new Set<string>();
    const items: MosqueApiItem[] = [];

    for (const feat of allFeatures) {
      const coords = feat.geometry?.coordinates;
      const props = feat.properties || {};
      if (!coords || coords.length < 2) continue;

      const elLng = coords[0];
      const elLat = coords[1];
      const dist = haversineMeters(lat, lng, elLat, elLng);
      if (dist > radius * 1.5) continue;

      const name = props.name || 'Masjid / Musholla';
      const dedupeKey = `${name.toLowerCase()}_${elLat.toFixed(4)}_${elLng.toFixed(4)}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const addressParts = [
        props.street,
        props.housenumber,
        props.district,
        props.city,
        props.state,
      ].filter(Boolean);

      items.push({
        id: `photon-${props.osm_type || 'n'}-${props.osm_id || Math.round(elLat * 1e5)}`,
        name,
        type: detectType(name),
        lat: elLat,
        lng: elLng,
        address:
          addressParts.length > 0 ? addressParts.join(', ') : 'Alamat belum tercatat di peta',
        distanceMeters: dist,
        direction: bearingDirection(lat, lng, elLat, elLng),
      });
    }

    return items.sort((a, b) => a.distanceMeters - b.distanceMeters);
  } catch {
    return null;
  }
}

async function fetchFromNominatim(
  lat: number,
  lng: number,
  radius: number
): Promise<MosqueApiItem[] | null> {
  try {
    const delta = Math.max(0.015, radius / 111000);
    const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=masjid&viewbox=${viewbox}&bounded=1&limit=30`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const list = (await res.json()) as NominatimPlace[];
    if (!Array.isArray(list)) return null;

    const items: MosqueApiItem[] = list.map((p) => {
      const elLat = parseFloat(p.lat);
      const elLng = parseFloat(p.lon);
      const name = p.name || p.display_name.split(',')[0] || 'Masjid';
      const addr = p.display_name.split(',').slice(1, 4).join(',').trim();
      return {
        id: `nom-${p.place_id}`,
        name,
        type: detectType(name),
        lat: elLat,
        lng: elLng,
        address: addr || p.display_name,
        distanceMeters: haversineMeters(lat, lng, elLat, elLng),
        direction: bearingDirection(lat, lng, elLat, elLng),
      };
    });

    return items.sort((a, b) => a.distanceMeters - b.distanceMeters);
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const photoName = searchParams.get('photoName');
  const city = searchParams.get('city');

  if (photoName && photoName.trim()) {
    const imageUrl = await lookupMosquePhoto(photoName);
    return NextResponse.json({ imageUrl });
  }

  // Geocode city if requested
  if (city && city.trim()) {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(city.trim())}`,
        { headers: { 'User-Agent': USER_AGENT } }
      );
      if (res.ok) {
        const places = (await res.json()) as NominatimPlace[];
        if (Array.isArray(places) && places.length > 0) {
          return NextResponse.json({
            location: {
              lat: parseFloat(places[0].lat),
              lng: parseFloat(places[0].lon),
              label: places[0].display_name.split(',').slice(0, 2).join(', '),
            },
          });
        }
      }
      // Fallback to Photon geocoder
      const photonRes = await fetch(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(city.trim())}&limit=1`,
        { headers: { 'User-Agent': USER_AGENT } }
      );
      if (photonRes.ok) {
        const json = (await photonRes.json()) as { features?: PhotonFeature[] };
        const feat = json.features?.[0];
        const c = feat?.geometry?.coordinates;
        if (c && c.length >= 2) {
          const label = [feat?.properties?.name, feat?.properties?.city, feat?.properties?.state]
            .filter(Boolean)
            .join(', ');
          return NextResponse.json({
            location: { lat: c[1], lng: c[0], label: label || city.trim() },
          });
        }
      }
      return NextResponse.json({ error: 'Lokasi tidak ditemukan' }, { status: 404 });
    } catch {
      return NextResponse.json({ error: 'Gagal mencari lokasi' }, { status: 502 });
    }
  }

  const lat = parseFloat(searchParams.get('lat') || '');
  const lng = parseFloat(searchParams.get('lng') || '');
  const radius = Math.min(Math.max(parseInt(searchParams.get('radius') || '2000', 10) || 2000, 500), 15000);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: 'Koordinat tidak valid' }, { status: 400 });
  }

  // Try Overpass first, then Photon, then Nominatim
  const overpassItems = await fetchFromOverpass(lat, lng, radius);
  if (overpassItems && overpassItems.length > 0) {
    return NextResponse.json({ source: 'overpass', items: overpassItems });
  }

  const photonItems = await fetchFromPhoton(lat, lng, radius);
  if (photonItems && photonItems.length > 0) {
    return NextResponse.json({ source: 'photon', items: photonItems });
  }

  const nominatimItems = await fetchFromNominatim(lat, lng, radius);
  if (nominatimItems && nominatimItems.length > 0) {
    return NextResponse.json({ source: 'nominatim', items: nominatimItems });
  }

  return NextResponse.json({ source: 'none', items: [] });
}
