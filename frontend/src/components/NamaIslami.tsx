"use client";

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Heart,
  Plus,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  ISLAMIC_NAMES,
  type IslamicName,
  type NameCategory,
  type NameGender,
} from '@/data/nama-islami';

const FAVORITES_STORAGE_KEY = 'alhikmah_nama_islami_favorites';

const CATEGORIES: Array<'all' | NameCategory> = [
  'all',
  'Nabi & Rasul',
  'Sahabat & Teladan',
  'Sahabiyah & Tokoh Wanita',
  'Al-Qur’an & Sifat Mulia',
  'Hamba Allah (Abdul ...)',
  'Islami Modern & Kekinian',
];

type GenderFilter = 'all' | NameGender | 'favorites';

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
  window.addEventListener('alhikmah-favorites-change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('alhikmah-favorites-change', callback);
  };
}

export default function NamaIslami() {
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | NameCategory>('all');
  const [initialFilter, setInitialFilter] = useState<string>('all');
  const [showAdab, setShowAdab] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Perangkai Nama (2-3 kata)
  const [builderGender, setBuilderGender] = useState<NameGender>('boy');
  const [builderNames, setBuilderNames] = useState<IslamicName[]>([]);

  const favoritesRaw = useSyncExternalStore(
    subscribeFavorites,
    getFavoritesSnapshot,
    getServerFavoritesSnapshot
  );

  const favorites = useMemo<string[]>(() => {
    try {
      const parsed = JSON.parse(favoritesRaw);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === 'string')
        : [];
    } catch {
      return [];
    }
  }, [favoritesRaw]);

  const toggleFavorite = (id: string) => {
    const next = favorites.includes(id)
      ? favorites.filter((item) => item !== id)
      : [...favorites, id];
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('alhikmah-favorites-change'));
    } catch {
      // Ignore localStorage write errors
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId((curr) => (curr === key ? null : curr)), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const counts = useMemo(() => {
    const boy = ISLAMIC_NAMES.filter((n) => n.gender === 'boy').length;
    const girl = ISLAMIC_NAMES.filter((n) => n.gender === 'girl').length;
    return { total: ISLAMIC_NAMES.length, boy, girl };
  }, []);

  const availableInitials = useMemo(() => {
    const set = new Set<string>();
    for (const item of ISLAMIC_NAMES) {
      if (genderFilter === 'boy' && item.gender !== 'boy') continue;
      if (genderFilter === 'girl' && item.gender !== 'girl') continue;
      if (genderFilter === 'favorites' && !favorites.includes(item.id)) continue;
      set.add(item.name.charAt(0).toUpperCase());
    }
    return Array.from(set).sort();
  }, [genderFilter, favorites]);

  const filteredNames = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ISLAMIC_NAMES.filter((item) => {
      if (genderFilter === 'boy' && item.gender !== 'boy') return false;
      if (genderFilter === 'girl' && item.gender !== 'girl') return false;
      if (genderFilter === 'favorites' && !favorites.includes(item.id)) return false;

      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (initialFilter !== 'all' && item.name.charAt(0).toUpperCase() !== initialFilter) {
        return false;
      }

      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.origin.toLowerCase().includes(q) ||
        item.reference.toLowerCase().includes(q) ||
        item.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    }).sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }, [search, genderFilter, categoryFilter, initialFilter, favorites]);

  const handleGenerateCombo = (wordCount: 2 | 3) => {
    const pool = ISLAMIC_NAMES.filter((n) => n.gender === builderGender);
    if (pool.length < wordCount) return;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    // Avoid combining two "Abdul ..." names in one sequence
    const picked: IslamicName[] = [];
    for (const candidate of shuffled) {
      const hasAbdul = picked.some((p) => p.category === 'Hamba Allah (Abdul ...)');
      if (hasAbdul && candidate.category === 'Hamba Allah (Abdul ...)') continue;
      picked.push(candidate);
      if (picked.length === wordCount) break;
    }
    setBuilderNames(picked);
  };

  const handleAddToBuilder = (item: IslamicName) => {
    setBuilderGender(item.gender);
    setBuilderNames((prev) => {
      // Reset if switching gender
      const sameGender = prev.filter((p) => p.gender === item.gender);
      if (sameGender.some((p) => p.id === item.id)) {
        return sameGender.filter((p) => p.id !== item.id);
      }
      if (sameGender.length >= 3) {
        return [...sameGender.slice(1), item];
      }
      return [...sameGender, item];
    });
  };

  const combinedLatin = builderNames.map((n) => n.name).join(' ');
  const combinedArabic = builderNames.map((n) => n.arabic).join(' ');
  const combinedMeaning = builderNames.map((n) => `${n.name} (${n.meaning})`).join(' • ');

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
          Al-Hikmah • Keluarga &amp; Parenting Islami
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold">
          Direktori &amp; Perangkai Nama Islami Anak
        </h1>
        <p className="text-emerald-100 text-sm max-w-2xl leading-relaxed">
          Kumpulan nama pilihan untuk anak laki-laki (putra) dan perempuan (putri) bersumber dari
          Al-Qur’an, Asmaul Husna, kisah para Nabi, Sahabat, dan Sahabiyah lengkap dengan tulisan
          Arab, arti, dan rujukannya.
        </p>
      </header>

      {/* Adab Memberi Nama (Collapsible) */}
      <section className="rounded-2xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/30 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdab((v) => !v)}
          className="w-full px-5 py-4 flex items-center justify-between text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              Adab &amp; Tuntunan Memberi Nama Anak dalam Islam
            </span>
          </div>
          {showAdab ? (
            <ChevronUp className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          )}
        </button>
        {showAdab && (
          <div className="px-5 pb-5 pt-1 text-sm text-slate-700 dark:text-slate-300 space-y-2 border-t border-emerald-200/60 dark:border-emerald-800/60">
            <ul className="list-disc pl-5 space-y-1.5 leading-relaxed">
              <li>
                <strong>Memilih makna yang baik &amp; menjadi doa:</strong> Rasulullah ﷺ bersabda,{' '}
                <em>
                  “Sesungguhnya kalian akan dipanggil pada hari kiamat dengan nama-nama kalian dan
                  nama ayah-ayah kalian, maka baguskanlah nama-nama kalian.”
                </em>{' '}
                (HR. Abu Dawud no. 4948).
              </li>
              <li>
                <strong>Nama paling dicintai Allah:</strong>{' '}
                <em>“Sesungguhnya nama yang paling dicintai Allah adalah Abdullah dan Abdurrahman.”</em>{' '}
                (HR. Muslim no. 2132).
              </li>
              <li>
                <strong>Waktu pemberian nama:</strong> Disunnahkan pada hari lahir atau pada hari
                ke-7 bersamaan dengan pelaksanaan aqiqah (HR. Tirmidzi no. 2832).
              </li>
              <li>
                <strong>Menghindari makna buruk atau menyelisihi akidah:</strong> Tidak menamai anak
                dengan nama yang bermakna celaan, kesombongan berlebih, atau penghambaan kepada
                selain Allah.
              </li>
            </ul>
          </div>
        )}
      </section>

      {/* Perangkai Nama (Generator 2-3 Kata) */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Perangkai Nama Islami (2–3 Kata)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Acak rangkaian nama otomatis atau klik tombol <strong>+ Rangkai</strong> pada kartu
              nama di bawah.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800/70">
              <button
                type="button"
                onClick={() => {
                  setBuilderGender('boy');
                  setBuilderNames((prev) => prev.filter((p) => p.gender === 'boy'));
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  builderGender === 'boy'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                Putra
              </button>
              <button
                type="button"
                onClick={() => {
                  setBuilderGender('girl');
                  setBuilderNames((prev) => prev.filter((p) => p.gender === 'girl'));
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  builderGender === 'girl'
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                Putri
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleGenerateCombo(2)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Acak 2 Kata
            </button>
            <button
              type="button"
              onClick={() => handleGenerateCombo(3)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Acak 3 Kata
            </button>
          </div>
        </div>

        {builderNames.length > 0 ? (
          <div className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  {combinedLatin}
                </p>
                <p
                  className="text-lg sm:text-xl text-emerald-800 dark:text-emerald-300 font-semibold mt-1"
                  dir="rtl"
                >
                  {combinedArabic}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      'builder-combo',
                      `${combinedLatin} (${combinedArabic})\nMakna: ${combinedMeaning}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 cursor-pointer"
                >
                  {copiedId === 'builder-combo' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Salin Rangkaian
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setBuilderNames([])}
                  title="Kosongkan rangkaian"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {builderNames.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 text-xs text-slate-700 dark:text-slate-200"
                >
                  <strong>{item.name}:</strong> {item.meaning}
                  <button
                    type="button"
                    onClick={() =>
                      setBuilderNames((prev) => prev.filter((p) => p.id !== item.id))
                    }
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    aria-label={`Hapus ${item.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400 italic">
            Belum ada nama dirangkai. Tekan tombol <strong>Acak 2 Kata</strong> /{' '}
            <strong>Acak 3 Kata</strong> atau pilih dari daftar nama di bawah.
          </p>
        )}
      </section>

      {/* Filter & Search Bar */}
      <section className="space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, arti, atau karakter (mis. Aisyah, cerdas, cahaya, pemberani)..."
            className="w-full pl-10 pr-10 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Hapus pencarian"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Gender Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setGenderFilter('all');
              setInitialFilter('all');
            }}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
              genderFilter === 'all'
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
            }`}
          >
            Semua ({counts.total})
          </button>
          <button
            type="button"
            onClick={() => {
              setGenderFilter('boy');
              setInitialFilter('all');
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
              genderFilter === 'boy'
                ? 'bg-sky-600 border-sky-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-400'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Anak Laki-laki / Putra ({counts.boy})
          </button>
          <button
            type="button"
            onClick={() => {
              setGenderFilter('girl');
              setInitialFilter('all');
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
              genderFilter === 'girl'
                ? 'bg-rose-600 border-rose-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-rose-400'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Anak Perempuan / Putri ({counts.girl})
          </button>
          <button
            type="button"
            onClick={() => {
              setGenderFilter('favorites');
              setInitialFilter('all');
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
              genderFilter === 'favorites'
                ? 'bg-amber-600 border-amber-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-amber-400'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            Favorit ({favorites.length})
          </button>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700'
                  : 'bg-slate-100 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {cat === 'all' ? 'Semua Kategori' : cat}
            </button>
          ))}
        </div>

        {/* Initials Filter */}
        {availableInitials.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setInitialFilter('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                initialFilter === 'all'
                  ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              A–Z
            </button>
            {availableInitials.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => setInitialFilter(letter)}
                className={`w-7 h-7 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  initialFilter === letter
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {letter}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          Menampilkan <strong>{filteredNames.length}</strong> nama Islami
        </span>
        {(search || categoryFilter !== 'all' || initialFilter !== 'all' || genderFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setGenderFilter('all');
              setCategoryFilter('all');
              setInitialFilter('all');
            }}
            className="text-emerald-700 dark:text-emerald-400 hover:underline font-medium cursor-pointer"
          >
            Reset Filter
          </button>
        )}
      </div>

      {/* Name Grid */}
      {filteredNames.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {genderFilter === 'favorites'
              ? 'Belum ada nama yang disimpan ke favorit.'
              : 'Tidak ada nama yang cocok dengan filter atau pencarian Anda.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {genderFilter === 'favorites'
              ? 'Klik ikon hati pada kartu nama untuk menyimpannya di sini.'
              : 'Coba gunakan kata kunci lain atau tekan Reset Filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNames.map((item) => {
            const isFav = favorites.includes(item.id);
            const inBuilder = builderNames.some((b) => b.id === item.id);
            const isBoy = item.gender === 'boy';

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4 shadow-xs hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                          {item.name}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            isBoy
                              ? 'bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300'
                              : 'bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {isBoy ? 'Putra' : 'Putri'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.origin}
                      </p>
                    </div>

                    <p
                      className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 shrink-0 leading-none pt-1"
                      dir="rtl"
                    >
                      {item.arabic}
                    </p>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    <strong>Arti:</strong> {item.meaning}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                      {item.reference}
                    </span>
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    {item.category}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAddToBuilder(item)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        inBuilder
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-700'
                      }`}
                    >
                      {inBuilder ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Dirangkai
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          Rangkai
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          item.id,
                          `${item.name} (${item.arabic}) — ${item.meaning} [${item.reference}]`
                        )
                      }
                      title="Salin nama dan arti"
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-emerald-600 transition-colors cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(item.id)}
                      title={isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isFav
                          ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-600'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
