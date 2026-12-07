"use client";

import { filterSurahs, selectSearchSurah } from "@/lib/surah-search";
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  BookOpenText,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pause,
  Search,
  Share2,
  Volume2,
  WifiOff
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { useLanguage } from "@/context/LanguageContext";
import ReadingReminder from "@/components/ReadingReminder";
import { loadQuranSurah, prepareOfflineQuran } from "@/lib/quran-offline-data";
import {
  cacheAsbabunNuzul,
  cacheTafsir,
  cacheVerse,
  getCachedAsbabunNuzul,
  getCachedTafsir
} from "@/lib/quran-offline-cache";

interface QuranVerse {
  status: string;
  surah: string;
  nomor_surah: number;
  nomor_ayat: number;
  teks_arab: string;
  teks_latin: string;
  terjemahan: string;
  audio?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const QARI_STORAGE_KEY = "quran_qari";
const QARI_OPTIONS = [
  { id: "Abdurrahman-as-Sudais", label: "Syaikh Abdurrahman As-Sudais" },
  { id: "Yasser-Al-Dosari", label: "Syaikh Yasser Al-Dosari" },
  { id: "Misyari-Rasyid-Al-Afasi", label: "Syaikh Misyari Rasyid Al-Afasy" },
  { id: "Abdullah-Al-Juhany", label: "Syaikh Abdullah Al-Juhany" },
  { id: "Abdul-Muhsin-Al-Qasim", label: "Syaikh Abdul Muhsin Al-Qasim" },
  { id: "Ibrahim-Al-Dossari", label: "Syaikh Ibrahim Al-Dossari" },
] as const;

function buildQariAudioUrl(surahNum: number, ayatNum: number, qariId: string): string {
  const s = String(surahNum).padStart(3, "0");
  const a = String(ayatNum).padStart(3, "0");
  return `https://cdn.equran.id/audio-partial/${qariId}/${s}${a}.mp3`;
}

type PageNotice = {
  message: string;
};

function isNetworkError(error: unknown) {
  if (error instanceof TypeError) return true;
  return typeof navigator !== "undefined" && !navigator.onLine;
}

/**
 * Ayat dibaca dari payload statis /quran-data (dibangun saat build), sehingga
 * Al-Qur'an tetap bisa dibuka tanpa internet. Hanya tafsir, asbabun nuzul, dan
 * murottal yang membutuhkan backend + koneksi.
 */
async function loadVerseFromStaticData(surahNumber: number, ayatNumber: number): Promise<QuranVerse> {
  const surah = await loadQuranSurah(surahNumber);
  const ayat = surah.ayat.find((item) => item.nomorAyat === ayatNumber);
  if (!ayat) throw new Error(`Ayat ${surahNumber}:${ayatNumber} tidak ditemukan.`);
  return {
    status: "success",
    surah: surah.namaLatin,
    nomor_surah: surahNumber,
    nomor_ayat: ayatNumber,
    teks_arab: ayat.teksArab,
    teks_latin: ayat.teksLatin,
    terjemahan: ayat.teksIndonesia,
    audio: ayat.audio,
  };
}

const SURAH_LIST = [
  { num: 1, name: "Al-Fatihah", verses: 7 },
  { num: 2, name: "Al-Baqarah", verses: 286 },
  { num: 3, name: "Ali 'Imran", verses: 200 },
  { num: 4, name: "An-Nisa'", verses: 176 },
  { num: 5, name: "Al-Ma'idah", verses: 120 },
  { num: 6, name: "Al-An'am", verses: 165 },
  { num: 7, name: "Al-A'raf", verses: 206 },
  { num: 8, name: "Al-Anfal", verses: 75 },
  { num: 9, name: "At-Tawbah", verses: 129 },
  { num: 10, name: "Yunus", verses: 109 },
  { num: 11, name: "Hud", verses: 123 },
  { num: 12, name: "Yusuf", verses: 111 },
  { num: 13, name: "Ar-Ra'd", verses: 43 },
  { num: 14, name: "Ibrahim", verses: 52 },
  { num: 15, name: "Al-Hijr", verses: 99 },
  { num: 16, name: "An-Nahl", verses: 128 },
  { num: 17, name: "Al-Isra'", verses: 111 },
  { num: 18, name: "Al-Kahf", verses: 110 },
  { num: 19, name: "Maryam", verses: 98 },
  { num: 20, name: "Taha", verses: 135 },
  { num: 21, name: "Al-Anbiya", verses: 112 },
  { num: 22, name: "Al-Hajj", verses: 78 },
  { num: 23, name: "Al-Mu'minun", verses: 118 },
  { num: 24, name: "An-Nur", verses: 64 },
  { num: 25, name: "Al-Furqan", verses: 77 },
  { num: 26, name: "Ash-Shu'ara", verses: 227 },
  { num: 27, name: "An-Naml", verses: 93 },
  { num: 28, name: "Al-Qasas", verses: 88 },
  { num: 29, name: "Al-Ankabut", verses: 69 },
  { num: 30, name: "Ar-Rum", verses: 60 },
  { num: 31, name: "Luqman", verses: 34 },
  { num: 32, name: "As-Sajdah", verses: 30 },
  { num: 33, name: "Al-Ahzab", verses: 73 },
  { num: 34, name: "Saba'", verses: 54 },
  { num: 35, name: "Fatir", verses: 45 },
  { num: 36, name: "Ya Sin", verses: 83 },
  { num: 37, name: "As-Saffat", verses: 182 },
  { num: 38, name: "Sad", verses: 88 },
  { num: 39, name: "Az-Zumar", verses: 75 },
  { num: 40, name: "Ghafir", verses: 85 },
  { num: 41, name: "Fussilat", verses: 54 },
  { num: 42, name: "Ash-Shura", verses: 53 },
  { num: 43, name: "Az-Zukhruf", verses: 89 },
  { num: 44, name: "Ad-Dukhan", verses: 59 },
  { num: 45, name: "Al-Jathiyah", verses: 37 },
  { num: 46, name: "Al-Ahqaf", verses: 35 },
  { num: 47, name: "Muhammad", verses: 38 },
  { num: 48, name: "Al-Fath", verses: 29 },
  { num: 49, name: "Al-Hujurat", verses: 18 },
  { num: 50, name: "Qaf", verses: 45 },
  { num: 51, name: "Adh-Dhariyat", verses: 60 },
  { num: 52, name: "At-Tur", verses: 49 },
  { num: 53, name: "An-Najm", verses: 62 },
  { num: 54, name: "Al-Qamar", verses: 55 },
  { num: 55, name: "Ar-Rahman", verses: 78 },
  { num: 56, name: "Al-Waqi'ah", verses: 96 },
  { num: 57, name: "Al-Hadid", verses: 29 },
  { num: 58, name: "Al-Mujadilah", verses: 22 },
  { num: 59, name: "Al-Hashr", verses: 24 },
  { num: 60, name: "Al-Mumtahanah", verses: 13 },
  { num: 61, name: "As-Saff", verses: 14 },
  { num: 62, name: "Al-Jumu'ah", verses: 11 },
  { num: 63, name: "Al-Munafiqun", verses: 11 },
  { num: 64, name: "At-Taghabun", verses: 18 },
  { num: 65, name: "At-Talaq", verses: 12 },
  { num: 66, name: "At-Tahrim", verses: 12 },
  { num: 67, name: "Al-Mulk", verses: 30 },
  { num: 68, name: "Al-Qalam", verses: 52 },
  { num: 69, name: "Al-Haqqah", verses: 52 },
  { num: 70, name: "Al-Ma'arij", verses: 44 },
  { num: 71, name: "Nuh", verses: 28 },
  { num: 72, name: "Al-Jinn", verses: 28 },
  { num: 73, name: "Al-Muzzammil", verses: 20 },
  { num: 74, name: "Al-Muddaththir", verses: 56 },
  { num: 75, name: "Al-Qiyamah", verses: 40 },
  { num: 76, name: "Al-Insan", verses: 31 },
  { num: 77, name: "Al-Mursalat", verses: 50 },
  { num: 78, name: "An-Naba'", verses: 40 },
  { num: 79, name: "An-Nazi'at", verses: 46 },
  { num: 80, name: "Abasa", verses: 42 },
  { num: 81, name: "At-Takwir", verses: 29 },
  { num: 82, name: "Al-Infitar", verses: 19 },
  { num: 83, name: "Al-Mutaffifin", verses: 36 },
  { num: 84, name: "Al-Inshiqaq", verses: 25 },
  { num: 85, name: "Al-Buruj", verses: 22 },
  { num: 86, name: "At-Tariq", verses: 17 },
  { num: 87, name: "Al-A'la", verses: 19 },
  { num: 88, name: "Al-Ghashiyah", verses: 26 },
  { num: 89, name: "Al-Fajr", verses: 30 },
  { num: 90, name: "Al-Balad", verses: 20 },
  { num: 91, name: "Ash-Shams", verses: 15 },
  { num: 92, name: "Al-Layl", verses: 21 },
  { num: 93, name: "Ad-Duha", verses: 11 },
  { num: 94, name: "Ash-Sharh", verses: 8 },
  { num: 95, name: "At-Tin", verses: 8 },
  { num: 96, name: "Al-Alaq", verses: 19 },
  { num: 97, name: "Al-Qadr", verses: 5 },
  { num: 98, name: "Al-Bayyinah", verses: 8 },
  { num: 99, name: "Az-Zalzalah", verses: 8 },
  { num: 100, name: "Al-Adiyat", verses: 11 },
  { num: 101, name: "Al-Qari'ah", verses: 11 },
  { num: 102, name: "At-Takathur", verses: 8 },
  { num: 103, name: "Al-Asr", verses: 3 },
  { num: 104, name: "Al-Humazah", verses: 9 },
  { num: 105, name: "Al-Fil", verses: 5 },
  { num: 106, name: "Quraysh", verses: 4 },
  { num: 107, name: "Al-Ma'un", verses: 7 },
  { num: 108, name: "Al-Kawthar", verses: 3 },
  { num: 109, name: "Al-Kafirun", verses: 6 },
  { num: 110, name: "An-Nasr", verses: 3 },
  { num: 111, name: "Al-Masad", verses: 5 },
  { num: 112, name: "Al-Ikhlas", verses: 4 },
  { num: 113, name: "Al-Falaq", verses: 5 },
  { num: 114, name: "An-Nas", verses: 6 },
];

const ARABIC_SIZES: Record<string, string> = {
  "1.5": "text-[1.5rem]!",
  "1.6": "text-[1.6rem]!",
  "1.7": "text-[1.7rem]!",
  "1.8": "text-[1.8rem]!",
  "1.9": "text-[1.9rem]!",
  "2.0": "text-[2.0rem]!",
  "2.1": "text-[2.1rem]!",
  "2.2": "text-[2.2rem]!",
  "2.3": "text-[2.3rem]!",
  "2.4": "text-[2.4rem]!",
  "2.5": "text-[2.5rem]!",
  "2.6": "text-[2.6rem]!",
  "2.7": "text-[2.7rem]!",
  "2.8": "text-[2.8rem]!",
  "2.9": "text-[2.9rem]!",
  "3.0": "text-[3.0rem]!",
  "3.1": "text-[3.1rem]!",
  "3.2": "text-[3.2rem]!",
  "3.3": "text-[3.3rem]!",
  "3.4": "text-[3.4rem]!",
  "3.5": "text-[3.5rem]!",
};

const POPULAR_SURAHS = [
  { num: 1, name: "Al-Fatihah" },
  { num: 18, name: "Al-Kahf" },
  { num: 36, name: "Ya Sin" },
  { num: 55, name: "Ar-Rahman" },
  { num: 56, name: "Al-Waqi'ah" },
  { num: 67, name: "Al-Mulk" },
  { num: 112, name: "Al-Ikhlas" }
];

type BookmarkPanelProps = {
  readonly verses: QuranVerse[];
  readonly isEn: boolean;
  readonly onClose: () => void;
  readonly onSelect: (verse: QuranVerse) => void;
};

function BookmarkPanel({ verses, isEn, onClose, onSelect }: BookmarkPanelProps) {
  return (
    <div className="glass-card rounded-3xl p-6 shadow-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-amber-500" /> {isEn ? "My Bookmarks" : "Bookmark Saya"}
        </h2>
        <button onClick={onClose} className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer">
          {isEn ? "Close" : "Tutup"}
        </button>
      </div>
      {verses.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-8">
          {isEn ? "No saved bookmarks yet." : "Belum ada bookmark tersimpan."}
        </p>
      ) : (
        <div className="space-y-3">
          {verses.map((verse) => (
            <button
              key={`${verse.nomor_surah}:${verse.nomor_ayat}`}
              onClick={() => onSelect(verse)}
              className="w-full text-left p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 hover:border-emerald-500/50 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">{verse.surah}</span>
                <span className="text-[10px] text-slate-500">
                  {isEn ? `Verse ${verse.nomor_ayat}` : `Ayat ${verse.nomor_ayat}`}
                </span>
              </div>
              <p className="arabic-text text-right text-lg text-slate-800 dark:text-emerald-100">{verse.teks_arab}</p>
              <p className="text-xs text-slate-500 mt-1 line-clamp-1">{verse.terjemahan}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type SurahReaderProps = {
  readonly verses: QuranVerse[];
  readonly fontSize: number;
  readonly isEn: boolean;
  readonly onBack: () => void;
};

function SurahReader({ verses, fontSize, isEn, onBack }: SurahReaderProps) {
  if (verses.length === 0) return null;

  return (
    <div id="quran-surah-reader" className="scroll-mt-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Surah {verses[0]?.surah} — {verses.length} {isEn ? "Verses" : "Ayat"}
        </h2>
        <button onClick={onBack} className="text-xs text-emerald-600 hover:text-emerald-500 cursor-pointer">
          {isEn ? "Back to Search" : "Kembali ke Pencarian"}
        </button>
      </div>
      {verses.map((verse) => (
        <div key={`${verse.nomor_surah}:${verse.nomor_ayat}`} className="glass-card rounded-3xl p-6 shadow-lg space-y-4 bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
              {isEn ? `Verse ${verse.nomor_ayat}` : `Ayat ${verse.nomor_ayat}`}
            </span>
          </div>
          <div className="py-4 px-3 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-2xl border border-emerald-500/20 text-right">
            <p lang="ar" dir="rtl" className={`arabic-text text-slate-900 dark:text-emerald-100 font-bold leading-[1.6]! tracking-wide ${ARABIC_SIZES[fontSize.toFixed(1)]}`}>
              {verse.teks_arab}
            </p>
          </div>
          <p className="text-xs text-slate-500 italic">&ldquo;{verse.teks_latin}&rdquo;</p>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80">
            {verse.terjemahan}
          </p>
        </div>
      ))}
    </div>
  );
}

type VerseToolbarProps = {
  readonly result: QuranVerse;
  readonly isPlaying: boolean;
  readonly selectedQari: string;
  readonly repeatMode: "off" | "one" | "surah";
  readonly autoPlaySurah: boolean;
  readonly showTafsir: boolean;
  readonly copied: boolean;
  readonly isBookmarked: boolean;
  readonly isEn: boolean;
  readonly onFontSizeChange: (change: number) => void;
  readonly onQariChange: (qariId: string) => void;
  readonly onAudioToggle: () => void;
  readonly onRepeatToggle: () => void;
  readonly onAutoPlayToggle: () => void;
  readonly onTafsirToggle: () => void;
  readonly onCopy: () => void;
  readonly onShare: () => void;
  readonly onBookmarkToggle: () => void;
};

function VerseToolbar({
  result,
  isPlaying,
  selectedQari,
  repeatMode,
  autoPlaySurah,
  showTafsir,
  copied,
  isBookmarked,
  isEn,
  onFontSizeChange,
  onQariChange,
  onAudioToggle,
  onRepeatToggle,
  onAutoPlayToggle,
  onTafsirToggle,
  onCopy,
  onShare,
  onBookmarkToggle,
}: VerseToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
      <div className="flex items-center gap-2">
        <span className="px-4 py-1.5 rounded-full bg-emerald-600 dark:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20">
          Surah {result.surah}
        </span>
        <span className="px-3 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-semibold text-xs border border-emerald-300/40 dark:border-emerald-700/50">
          {isEn ? `Verse #${result.nomor_ayat}` : `Ayat Ke-${result.nomor_ayat}`}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
          <button onClick={() => onFontSizeChange(-0.2)} className="px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-500 cursor-pointer" title={isEn ? "Decrease text size" : "Kecilkan Teks Arab"}>A-</button>
          <span className="text-[10px] text-slate-400 px-1">{isEn ? "Size" : "Ukuran"}</span>
          <button onClick={() => onFontSizeChange(0.2)} className="px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-500 cursor-pointer" title={isEn ? "Increase text size" : "Besarkan Teks Arab"}>A+</button>
        </div>

        {/* Qari selector + audio controls */}
        <div className="flex items-center gap-1.5">
          <select
            aria-label={isEn ? "Select Qari" : "Pilih Qori Murottal"}
            value={selectedQari}
            onChange={(e) => onQariChange(e.target.value)}
            className="max-w-44 px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            title={isEn ? "Choose Qari (Reciter)" : "Pilih Qori Murottal"}
          >
            {QARI_OPTIONS.map((q) => (
              <option key={q.id} value={q.id}>{q.label}</option>
            ))}
          </select>

          {/* Play/Pause */}
          <button
            onClick={onAudioToggle}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer ${isPlaying ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20" : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 border-slate-200 dark:border-slate-700"}`}
            title={isPlaying ? (isEn ? "Pause" : "Jeda") : (isEn ? "Play" : "Putar")}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Repeat mode: off → one → surah */}
          <button
            onClick={onRepeatToggle}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer text-xs font-bold ${
              repeatMode === "off"
                ? "bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700"
                : repeatMode === "one"
                  ? "bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700"
                  : "bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700"
            }`}
            title={
              repeatMode === "off"
                ? (isEn ? "Repeat: Off" : "Ulangi: Mati")
                : repeatMode === "one"
                  ? (isEn ? "Repeat: 1 Verse" : "Ulangi: 1 Ayat")
                  : (isEn ? "Repeat: Whole Surah" : "Ulangi: Seluruh Surah")
            }
          >
            {repeatMode === "off" ? "🔁" : repeatMode === "one" ? "🔂" : "🔃"}
          </button>

          {/* Auto-play surah */}
          <button
            onClick={onAutoPlayToggle}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
              autoPlaySurah
                ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-400 dark:border-emerald-600"
                : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700"
            }`}
            title={autoPlaySurah ? (isEn ? "Stop Auto-play Surah" : "Hentikan Putar Otomatis Surah") : (isEn ? "Auto-play Surah (verse by verse)" : "Putar Otomatis Surah (ayat demi ayat)")}
          >
            ▶▶
          </button>
        </div>

        <button onClick={onTafsirToggle} className={`p-2.5 rounded-xl border transition-all cursor-pointer ${showTafsir ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20" : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 border-slate-200 dark:border-slate-700"}`} title={isEn ? "View Tafsir" : "Lihat Tafsir"}>
          <BookOpenText className="w-4 h-4" />
        </button>

        <button onClick={onCopy} className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer" title={isEn ? "Copy Verse" : "Salin Ayat"}>
          {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
        </button>

        <button onClick={onShare} className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer" title={isEn ? "Share Verse" : "Bagikan Ayat"}>
          <Share2 className="w-4 h-4" />
        </button>

        <button onClick={onBookmarkToggle} className={`p-2.5 rounded-xl border transition-all cursor-pointer ${isBookmarked ? "bg-amber-500 text-white border-amber-600 shadow-md shadow-amber-500/20" : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:text-amber-500"}`} title={isEn ? "Save Bookmark" : "Simpan Bookmark"}>
          {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export default function QuranPage() {
  const { language } = useLanguage();
  const isEn = language === "en";

  const [surah, setSurah] = useState(1);
  const [ayat, setAyat] = useState(1);
  const [result, setResult] = useState<QuranVerse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingAction, setLoadingAction] = useState<"verse" | "surah" | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [fontSize, setFontSize] = useState(2.2);
  const [copied, setCopied] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [viewMode, setViewMode] = useState<"single" | "surah">("single");
  const [surahVerses, setSurahVerses] = useState<QuranVerse[]>([]);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [bookmarkedVerses, setBookmarkedVerses] = useState<QuranVerse[]>([]);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  // --- Repeat & Auto-play ---
  const [repeatMode, setRepeatMode] = useState<"off" | "one" | "surah">("off");
  const [autoPlaySurah, setAutoPlaySurah] = useState(false);
  const autoPlayRef = useRef(false);
  const repeatModeRef = useRef<"off" | "one" | "surah">("off");
  // keep refs in sync for use inside audio event handlers
  useEffect(() => { autoPlayRef.current = autoPlaySurah; }, [autoPlaySurah]);
  useEffect(() => { repeatModeRef.current = repeatMode; }, [repeatMode]);
  const [selectedQariState, setSelectedQariState] = useState<string>(() => {
    if (typeof window === "undefined") return QARI_OPTIONS[0].id;
    try {
      const saved = localStorage.getItem(QARI_STORAGE_KEY);
      if (saved && QARI_OPTIONS.some((q) => q.id === saved)) return saved;
    } catch {}
    return QARI_OPTIONS[0].id;
  });

  const handleQariChange = (qariId: string) => {
    setSelectedQariState(qariId);
    setIsPlaying(false);
    try { localStorage.setItem(QARI_STORAGE_KEY, qariId); } catch {}
  };
  // Ref to hold fetchVerseAndPlay so it can be called from inside the audio useEffect
  // without being a forward reference (declared after the effect)
  const fetchVerseAndPlayRef = useRef<(s: number, a: number) => void>(() => {});
  const [tafsir, setTafsir] = useState<string | null>(null);
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [showTafsir, setShowTafsir] = useState(false);
  const [asbabunNuzul, setAsbabunNuzul] = useState<string | null>(null);
  const [asbabLoading, setAsbabLoading] = useState(false);
  const [pageNotice, setPageNotice] = useState<PageNotice | null>(null);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.onLine) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (!cancelled) void prepareOfflineQuran();
    }, 4000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  // Asbabun nuzul needs the backend, so it is skipped (not fetched) while offline.
  const asbabRequestKey = result && viewMode === "single" ? `${result.nomor_surah}:${result.nomor_ayat}` : null;

  useEffect(() => {
    if (!asbabRequestKey) return;
    let active = true;
    const [surahNumber, ayatNumber] = asbabRequestKey.split(":").map(Number);

    fetch(`${API_URL}/api/quran/asbabun-nuzul`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ surah: surahNumber, ayat: ayatNumber }),
    })
      .then((response) => {
        if (!response.ok) throw new Error("Gagal memuat asbabun nuzul");
        return response.json();
      })
      .then((data) => {
        if (!active) return;
        const text = data.asbabun_nuzul || (isEn ? "No specific occasion of revelation mentioned in this tafsir source." : "Tidak ada riwayat sebab turunnya ayat yang dijelaskan dalam sumber tafsir ini.");
        setAsbabunNuzul(text);
        setAsbabLoading(false);
        cacheAsbabunNuzul(surahNumber, ayatNumber, text);
      })
      .catch(() => {
        if (!active) return;
        const fallback = getCachedAsbabunNuzul(surahNumber, ayatNumber);
        const isOffline = typeof navigator !== "undefined" && !navigator.onLine;
        setAsbabunNuzul(
          fallback ||
            (isOffline
              ? (isEn
                  ? "Occasion of revelation for this verse is not cached on this device. Arabic and translation remain readable offline. Open once while online to save."
                  : "Asbabun nuzul untuk ayat ini belum tersimpan di cache perangkat. Teks Arab dan terjemahan ayat tetap dapat dibaca secara offline. Buka sekali saat online untuk menyimpannya ke perangkat.")
              : (isEn
                  ? "Unable to load asbabun nuzul. Check connection and retry."
                  : "Asbabun nuzul belum dapat dimuat. Periksa koneksi lalu tampilkan ayat kembali."))
        );
        setAsbabLoading(false);
      });
    return () => { active = false; };
  }, [asbabRequestKey, isEn]);

  const audioUrl = result
    ? buildQariAudioUrl(result.nomor_surah, result.nomor_ayat, selectedQariState)
    : undefined;

  // Refs for use inside audio event callbacks (avoid stale closure)
  const surahRef = useRef(surah);
  const ayatRef = useRef(ayat);
  const selectedSurahInfoRef = useRef<{ num: number; name: string; verses: number } | undefined>(undefined);
  useEffect(() => { surahRef.current = surah; }, [surah]);
  useEffect(() => { ayatRef.current = ayat; }, [ayat]);

  useEffect(() => {
    if (!audioUrl) return;
    const audio = new Audio();
    audio.preload = "none";
    audio.src = audioUrl;

    const onEnded = () => {
      const mode = repeatModeRef.current;
      if (mode === "one") {
        // repeat same ayat
        audio.currentTime = 0;
        audio.play().catch(() => setIsPlaying(false));
        return;
      }
      if (mode === "surah" || autoPlayRef.current) {
        // advance to next verse
        const maxVerses = selectedSurahInfoRef.current?.verses ?? 1;
        const nextAyat = ayatRef.current + 1;
        if (nextAyat <= maxVerses) {
          setAyat(nextAyat);
          // fetchVerse will trigger audioUrl change → new Audio obj → auto-play
          void fetchVerseAndPlayRef.current(surahRef.current, nextAyat);
        } else {
          // end of surah
          setIsPlaying(false);
          setAutoPlaySurah(false);
        }
        return;
      }
      setIsPlaying(false);
    };

    const onPause = () => { if (!autoPlayRef.current && repeatModeRef.current === "off") setIsPlaying(false); };

    audio.addEventListener("ended", onEnded);
    audio.addEventListener("pause", onPause);
    audioRef.current = audio;
    return () => {
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("pause", onPause);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    };
  }, [audioUrl]);

  const selectedSurahInfo = SURAH_LIST.find((s) => s.num === surah);
  // keep ref in sync for audio callbacks
  useEffect(() => { selectedSurahInfoRef.current = selectedSurahInfo; }, [selectedSurahInfo]);
  const filteredSurahs = filterSurahs(SURAH_LIST, searchQuery);
  const hasSelection = filteredSurahs.some(s => s.num === surah);
  const requestVersion = useRef(0);

  const changeSearch = (query: string) => {
    setSearchQuery(query);
    const next = selectSearchSurah(SURAH_LIST, query, surah);
    requestVersion.current += 1;
    setLoading(false);
    setLoadingAction(null);
    setResult(null);
    setSurahVerses([]);
    resetMediaState();
    if (next !== null && next !== surah) {
      setSurah(next);
      setAyat(1);
    }
  };

  const resetMediaState = () => {
    audioRef.current?.pause();
    setIsPlaying(false);
    setAutoPlaySurah(false);
    setTafsir(null);
    setShowTafsir(false);
  };

  const syncBookmarkState = (surahNumber: number, ayatNumber: number) => {
    try {
      const savedBookmarks: string[] = JSON.parse(localStorage.getItem("quran_bookmarks") || "[]");
      setIsBookmarked(savedBookmarks.includes(`${surahNumber}:${ayatNumber}`));
    } catch {
      setIsBookmarked(false);
    }
  };

  // fetchVerseAndPlay: fetch a verse then auto-play it (used by auto-play chain)
  const fetchVerseAndPlay = async (targetSurah: number, targetAyat: number) => {
    setAyat(targetAyat);
    const version = ++requestVersion.current;
    setLoading(true);
    setLoadingAction("verse");
    setResult(null);
    setCopied(false);
    setAsbabunNuzul(null);
    setAsbabLoading(true);
    setPageNotice(null);
    try {
      const verse = await loadVerseFromStaticData(targetSurah, targetAyat);
      if (version !== requestVersion.current) return;
      setResult(verse);
      cacheVerse(verse);
      syncBookmarkState(targetSurah, targetAyat);
      // Audio useEffect will rebuild the audio object; play after a tick
      setTimeout(() => {
        audioRef.current?.play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }, 120);
    } catch {
      if (version !== requestVersion.current) return;
      setIsPlaying(false);
      setAutoPlaySurah(false);
    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
        setLoadingAction(null);
        setAsbabLoading(false);
      }
    }
  };
  useEffect(() => { fetchVerseAndPlayRef.current = fetchVerseAndPlay; });

  const toggleAudio = () => {
    const el = audioRef.current;
    if (!el || !result) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "warning",
        title: isEn ? "Recitation requires an internet connection" : "Murottal membutuhkan koneksi internet",
        showConfirmButton: false,
        timer: 2200,
      });
      return;
    }
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  const toggleRepeat = () => {
    setRepeatMode((prev) => {
      const next = prev === "off" ? "one" : prev === "one" ? "surah" : "off";
      return next;
    });
  };

  const toggleAutoPlay = () => {
    if (autoPlaySurah) {
      setAutoPlaySurah(false);
      audioRef.current?.pause();
      setIsPlaying(false);
      return;
    }
    if (!result) return;
    setAutoPlaySurah(true);
    setRepeatMode("off");
    // Start playing current ayat if not already
    if (!isPlaying) {
      audioRef.current?.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const toggleTafsir = async () => {
    if (showTafsir) {
      setShowTafsir(false);
      return;
    }
    setShowTafsir(true);
    if (tafsir || !result) return;
    const surahNumber = result.nomor_surah;
    const ayatNumber = result.nomor_ayat;
    const cached = getCachedTafsir(surahNumber, ayatNumber);
    setTafsirLoading(true);

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setTafsir(cached || (isEn ? "Tafsir is not cached on this device yet. Open while online to read offline." : "Tafsir belum tersimpan di perangkat. Buka tafsir ini saat online agar bisa dibaca offline."));
      setTafsirLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/quran/tafsir`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ surah: surahNumber, ayat: ayatNumber }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || (isEn ? "Tafsir not found" : "Tafsir tidak ditemukan"));
      setTafsir(data.tafsir);
      cacheTafsir(surahNumber, ayatNumber, data.tafsir);
    } catch {
      setTafsir(getCachedTafsir(surahNumber, ayatNumber) || (isEn ? "Unable to load tafsir. Check your connection and try again." : "Tafsir belum dapat dimuat. Periksa koneksi lalu coba lagi."));
    } finally {
      setTafsirLoading(false);
    }
  };

  const fetchVerse = async (targetSurah = surah, targetAyat = ayat) => {
    const version = ++requestVersion.current;
    setLoading(true);
    setLoadingAction("verse");
    setResult(null);
    setCopied(false);
    resetMediaState();

    const offline = typeof navigator !== "undefined" && !navigator.onLine;
    if (offline) {
      const cached = getCachedAsbabunNuzul(targetSurah, targetAyat);
      setAsbabunNuzul(
        cached ||
          (isEn
            ? "Occasion of revelation for this verse is not cached on this device. Arabic and translation remain readable offline. Open once while online to save."
            : "Asbabun nuzul untuk ayat ini belum tersimpan di cache perangkat. Teks Arab dan terjemahan ayat tetap dapat dibaca secara offline. Buka sekali saat online untuk menyimpannya ke perangkat.")
      );
      setAsbabLoading(false);
    } else {
      setAsbabunNuzul(null);
      const sameVerse = result?.nomor_surah === targetSurah && result?.nomor_ayat === targetAyat;
      setAsbabLoading(!sameVerse);
    }
    setPageNotice(null);

    try {
      const verse = await loadVerseFromStaticData(targetSurah, targetAyat);
      if (version !== requestVersion.current) return;
      setResult(verse);
      cacheVerse(verse);
      syncBookmarkState(targetSurah, targetAyat);
    } catch (err: unknown) {
      if (version !== requestVersion.current) return;
      const surahName = SURAH_LIST.find((s) => s.num === targetSurah)?.name || `Surah ${targetSurah}`;
      const offlineNow = typeof navigator !== "undefined" && !navigator.onLine;

      if (offlineNow && isNetworkError(err)) {
        setPageNotice({
          message: isEn
            ? `Qur'an data for ${surahName} verse ${targetAyat} is not cached on this device yet. Open the Qur'an page once while online to save all 114 surahs for offline reading.`
            : `Data Al-Qur'an ${surahName} ayat ${targetAyat} belum tersimpan di perangkat ini. Buka halaman Qur'an sekali saat online agar seluruh 114 surah tersimpan, lalu ayat bisa dibaca tanpa internet.`,
        });
      } else {
        setPageNotice({
          message: err instanceof Error ? err.message : (isEn ? "Failed to retrieve verse data." : "Gagal mengambil data ayat."),
        });
      }
      setAsbabunNuzul(null);
      setAsbabLoading(false);
    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
        setLoadingAction(null);
      }
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = Number(params.get("surah"));
    const a = Number(params.get("ayat"));
    const max = SURAH_LIST.find(item => item.num === s)?.verses;
    if (!max || !Number.isInteger(a) || a < 1 || a > max) return;
    const timer = window.setTimeout(() => {
      setSurah(s);
      setAyat(a);
      void fetchVerse(s, a);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goPrevVerse = () => {
    if (ayat > 1) {
      setAyat(ayat - 1);
      fetchVerse(surah, ayat - 1);
    }
  };

  const goNextVerse = () => {
    const maxVerses = selectedSurahInfo?.verses || 1;
    if (ayat < maxVerses) {
      setAyat(ayat + 1);
      fetchVerse(surah, ayat + 1);
    }
  };

  const copyVerse = () => {
    if (!result) return;
    const textToCopy = `${result.surah} (${result.nomor_surah}:${result.nomor_ayat})\n\n${result.teks_arab}\n\nLatin: ${result.teks_latin}\n\n${isEn ? "Translation" : "Terjemahan"}: "${result.terjemahan}"`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareVerse = async () => {
    if (!result) return;
    const title = `${result.surah} (${result.nomor_surah}:${result.nomor_ayat})`;
    const text = `${title}\n\n${result.teks_arab}\n\n${isEn ? "Translation" : "Terjemahan"}: ${result.terjemahan}`;
    const url = `${window.location.origin}/quran?surah=${result.nomor_surah}&ayat=${result.nomor_ayat}`;

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${text}\n\n${url}`);
      await Swal.fire({ toast: true, position: "top-end", icon: "success", title: isEn ? "Verse and link copied" : "Ayat dan tautan disalin", showConfirmButton: false, timer: 1800 });
    } catch {
      await Swal.fire({ icon: "error", title: isEn ? "Unable to share" : "Gagal membagikan", text: isEn ? "Your browser could not open sharing or copy the link." : "Browser tidak dapat membuka menu berbagi atau menyalin tautan." });
    }
  };

  const toggleBookmark = () => {
    if (!result) return;
    const bookmarkKey = `${result.nomor_surah}:${result.nomor_ayat}`;
    const savedBookmarks: string[] = JSON.parse(localStorage.getItem("quran_bookmarks") || "[]");

    let updated: string[];
    if (savedBookmarks.includes(bookmarkKey)) {
      updated = savedBookmarks.filter((k) => k !== bookmarkKey);
      setIsBookmarked(false);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'info',
        title: isEn ? 'Bookmark removed' : 'Bookmark dihapus',
        showConfirmButton: false,
        timer: 1500
      });
    } else {
      updated = [...savedBookmarks, bookmarkKey];
      setIsBookmarked(true);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: isEn ? 'Bookmark saved!' : 'Bookmark disimpan!',
        showConfirmButton: false,
        timer: 1500
      });
    }
    localStorage.setItem("quran_bookmarks", JSON.stringify(updated));
  };

  const loadBookmarks = async () => {
    let savedKeys: string[] = [];
    try {
      savedKeys = JSON.parse(localStorage.getItem("quran_bookmarks") || "[]");
    } catch {
      savedKeys = [];
    }
    if (savedKeys.length === 0) {
      setBookmarkedVerses([]);
      setShowBookmarks(true);
      return;
    }

    const offline = typeof navigator !== "undefined" && !navigator.onLine;
    const verses: QuranVerse[] = [];
    let missing = 0;

    for (const key of savedKeys) {
      const [s, a] = key.split(":").map(Number);
      try {
        const verse = await loadVerseFromStaticData(s, a);
        verses.push(verse);
        cacheVerse(verse);
      } catch {
        missing += 1;
      }
    }

    setBookmarkedVerses(verses);
    setShowBookmarks(true);
    if (missing > 0) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "info",
        title: offline
          ? isEn ? `${missing} bookmarks not cached on device` : `${missing} bookmark belum tersimpan di perangkat`
          : isEn ? `${missing} bookmarks failed to load` : `${missing} bookmark gagal dimuat`,
        showConfirmButton: false,
        timer: 2800,
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <ReadingReminder />
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-emerald-800 via-teal-800 to-emerald-900 text-white p-6 md:p-8 shadow-xl shadow-emerald-900/10">
        <div className="absolute top-0 right-0 -mr-12 -mt-12 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider mb-2">
              <BookOpen className="w-4 h-4" /> {isEn ? "Digital Holy Qur'an" : "Al-Qur'an Al-Karim Digital"}
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              {isEn ? "Qur'an Verse Search" : "Pencarian Ayat Al-Qur'an"}
            </h1>
            <p className="text-sm text-emerald-100/80 mt-1 max-w-xl">
              {isEn
                ? "Search authentic Arabic text, Latin transliteration, and translation for all 114 Surahs. Verses are stored locally for offline reading."
                : "Cari teks Arab, transliterasi Latin, dan terjemahan bahasa Indonesia yang otentik untuk 114 Surah. Seluruh ayat tersimpan di perangkat, jadi tetap bisa dibaca tanpa internet."}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadBookmarks}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/10 text-white text-xs font-bold transition-all cursor-pointer"
            >
              <Bookmark className="w-4 h-4" /> Bookmark
            </button>
            <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10 text-center">
              <span className="text-xs text-emerald-200 uppercase font-semibold block">
                {isEn ? "Total Surahs" : "Total Surah"}
              </span>
              <span className="text-2xl font-black text-white">
                {isEn ? "114 Surahs" : "114 Surah"}
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10 text-center">
              <span className="text-xs text-emerald-200 uppercase font-semibold block">
                {isEn ? "Offline Mode" : "Bisa Offline"}
              </span>
              <span className="text-2xl font-black text-white">
                {isOnline ? (isEn ? "Ready" : "Siap") : (isEn ? "Active" : "Aktif")}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bookmarks View */}
      {showBookmarks && (
        <BookmarkPanel
          verses={bookmarkedVerses}
          isEn={isEn}
          onClose={() => setShowBookmarks(false)}
          onSelect={(verse) => {
            requestVersion.current += 1;
            setLoading(false);
            setLoadingAction(null);
            setSearchQuery("");
            setSurah(verse.nomor_surah);
            setAyat(verse.nomor_ayat);
            setResult(verse);
            setAsbabunNuzul(null);
            setAsbabLoading(true);
            setShowBookmarks(false);
            setViewMode("single");
          }}
        />
      )}

      {/* Peringatan koneksi / gagal muat */}
      {pageNotice && (
        <div className="flex items-start gap-3 rounded-2xl border border-sky-300/70 bg-sky-50 px-4 py-3 text-sky-900 shadow-sm dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-100">
          <WifiOff aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <p className="min-w-0 flex-1 text-sm leading-relaxed opacity-90">
            {pageNotice.message}
          </p>
        </div>
      )}

      {/* Popular Surah Quick Bar */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
          {isEn ? "⭐ Popular Surahs:" : "⭐ Pintasan Surah Populer:"}
        </p>
        <div className="flex flex-wrap gap-2">
          {POPULAR_SURAHS.map((s) => (
            <button
              key={s.num}
              onClick={() => {
                setSurah(s.num);
                setAyat(1);
                setViewMode("single");
                setSearchQuery("");
                fetchVerse(s.num, 1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                surah === s.num
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/25"
                  : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/60 hover:border-emerald-500 dark:hover:border-emerald-500"
              }`}
            >
              {s.num}. {s.name}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Selector Card */}
      <div className="glass-card rounded-3xl p-6 shadow-xl space-y-6 bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Surah Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              {isEn ? `Select Surah (${SURAH_LIST.length})` : `Pilih Surah (${SURAH_LIST.length})`}
            </label>
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400 dark:text-slate-500" />
                <input
                  type="text"
                  placeholder={isEn ? "Search surah name/number..." : "Cari nama/nomor surah..."}
                  value={searchQuery}
                  onChange={(e) => changeSearch(e.target.value)}
                  aria-label={isEn ? "Search surah name or number" : "Cari nama atau nomor surah"}
                  className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <select
                value={hasSelection ? surah : ""}
                aria-label={isEn ? "Select surah" : "Pilih surah"}
                disabled={!filteredSurahs.length}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  requestVersion.current += 1;
                  setLoading(false);
                  setResult(null);
                  setSurahVerses([]);
                  resetMediaState();
                  setSurah(val);
                  setAyat(1);
                  setViewMode("single");
                }}
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-sm cursor-pointer"
              >
                {!filteredSurahs.length && <option value="">{isEn ? "Surah not found" : "Surah tidak ditemukan"}</option>}
                {filteredSurahs.map((s) => (
                  <option key={s.num} value={s.num} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100">
                    {s.num}. {s.name} ({s.verses} {isEn ? "Verses" : "Ayat"})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Ayat Counter */}
          <div>
            <label htmlFor="quran-verse-number" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              {isEn ? `Verse Number (Max: ${selectedSurahInfo?.verses || 286})` : `Nomor Ayat (Maks: ${selectedSurahInfo?.verses || 286})`}
            </label>
            
            <div className="flex items-center gap-3 mt-2">
              <button
                type="button"
                onClick={() => setAyat((prev) => Math.max(1, prev - 1))}
                className="w-12 h-12 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center text-lg active:scale-95 cursor-pointer"
              >
                -
              </button>

              <input
                id="quran-verse-number"
                type="number"
                min={1}
                max={selectedSurahInfo?.verses || 286}
                value={ayat}
                onChange={(e) => setAyat(Math.min(selectedSurahInfo?.verses || 1, Math.max(1, Math.trunc(Number(e.target.value)) || 1)))}
                className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-center text-lg"
              />

              <button
                type="button"
                onClick={() => setAyat((prev) => Math.min(selectedSurahInfo?.verses || 286, prev + 1))}
                className="w-12 h-12 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center text-lg active:scale-95 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div>
          <button
            onClick={() => { setViewMode("single"); fetchVerse(); }}
            disabled={loading || !hasSelection}
            className="min-h-12 w-full px-4 py-3 bg-linear-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-2xl shadow-lg shadow-emerald-600/25 disabled:opacity-50 transition-all active:scale-[0.99] font-semibold text-sm leading-5 sm:text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>
                  {loadingAction === "verse"
                    ? (isEn ? "Loading verse..." : "Memuat ayat...")
                    : (isEn ? "Loading surah..." : "Memuat surah...")}
                </span>
              </span>
            ) : (
              <>
                <Search aria-hidden="true" className="size-5 shrink-0" />
                <span className="whitespace-nowrap">{isEn ? "Show Verse" : "Tampilkan Ayat"}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Single Verse Result */}
      {result && viewMode === "single" && (
        <div className="glass-card rounded-3xl p-6 md:p-8 shadow-2xl space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300 relative border-2 border-emerald-500/30 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100">
          <VerseToolbar
            result={result}
            isPlaying={isPlaying}
            selectedQari={selectedQariState}
            repeatMode={repeatMode}
            autoPlaySurah={autoPlaySurah}
            showTafsir={showTafsir}
            copied={copied}
            isBookmarked={isBookmarked}
            isEn={isEn}
            onFontSizeChange={(change) => setFontSize((previous) => Math.min(3.5, Math.max(1.5, previous + change)))}
            onQariChange={handleQariChange}
            onAudioToggle={toggleAudio}
            onRepeatToggle={toggleRepeat}
            onAutoPlayToggle={toggleAutoPlay}
            onTafsirToggle={toggleTafsir}
            onCopy={copyVerse}
            onShare={shareVerse}
            onBookmarkToggle={toggleBookmark}
          />

          <div className="py-6 px-4 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-2xl border border-emerald-500/20 text-right">
            <p lang="ar" dir="rtl" className={`arabic-text text-slate-900 dark:text-emerald-100 font-bold leading-[1.6]! tracking-wide ${ARABIC_SIZES[fontSize.toFixed(1)]}`}>
              {result.teks_arab}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80">
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block mb-1">
              {isEn ? "Latin Transliteration:" : "Transliterasi Latin:"}
            </span>
            <p className="text-sm md:text-base text-slate-700 dark:text-slate-300 italic leading-relaxed">&ldquo;{result.teks_latin}&rdquo;</p>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
              {isEn ? "Indonesian Translation:" : "Terjemahan Bahasa Indonesia:"}
            </span>
            <p className="text-sm md:text-base text-slate-800 dark:text-slate-200 leading-relaxed font-normal bg-white dark:bg-slate-800/90 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm">
              {result.terjemahan}
            </p>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
              {isEn ? "Occasion of Revelation (Asbabun Nuzul):" : "Asbabun Nuzul:"}
            </span>
            <p className="text-sm md:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap bg-amber-50 dark:bg-amber-950/30 p-5 rounded-2xl border border-amber-200/60 dark:border-amber-800/40">
              {asbabLoading ? (isEn ? "Loading asbabun nuzul..." : "Memuat asbabun nuzul...") : asbabunNuzul}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEn ? "Source: Ministry of Religious Affairs (Kemenag) via EQuran.id" : "Sumber: Tafsir Kemenag via EQuran.id"}
            </p>
          </div>

          {showTafsir && (
            <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <BookOpenText className="w-3.5 h-3.5" /> {isEn ? "Brief Exegesis (Tafsir):" : "Tafsir Ringkas:"}
              </span>
              <div className="text-sm md:text-base text-slate-700 dark:text-slate-300 leading-relaxed bg-amber-50 dark:bg-amber-950/30 p-5 rounded-2xl border border-amber-200/60 dark:border-amber-800/40 shadow-sm max-h-96 overflow-y-auto">
                {tafsirLoading ? (
                  <span className="flex items-center gap-2 text-slate-500">
                    <span className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    <span>{isEn ? "Loading tafsir…" : "Memuat tafsir…"}</span>
                  </span>
                ) : (
                  <p className="whitespace-pre-wrap wrap-break-word">{tafsir}</p>
                )}
              </div>
            </div>
          )}

          {/* Prev/Next Navigation */}
          <nav aria-label={isEn ? "Verse navigation" : "Navigasi ayat"} className="grid grid-cols-2 items-center gap-3 pt-4 border-t border-slate-200/80 dark:border-slate-800/80 sm:grid-cols-[1fr_auto_1fr]">
            <button
              aria-label={isEn ? "Previous verse" : "Ayat sebelumnya"}
              onClick={goPrevVerse}
              disabled={ayat <= 1}
              className="inline-flex min-h-12 min-w-0 items-center justify-center gap-2 px-3 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 transition-all text-sm font-medium cursor-pointer"
            >
              <ChevronLeft aria-hidden="true" className="size-4 shrink-0" /><span className="whitespace-nowrap">{isEn ? "Previous" : "Sebelumnya"}</span>
            </button>
            <span className="col-span-2 row-start-1 text-center text-sm text-slate-500 dark:text-slate-400 font-medium tabular-nums sm:col-span-1 sm:col-start-2">
              {isEn ? `Verse ${ayat} / ${selectedSurahInfo?.verses}` : `Ayat ${ayat} / ${selectedSurahInfo?.verses}`}
            </span>
            <button
              aria-label={isEn ? "Next verse" : "Ayat selanjutnya"}
              onClick={goNextVerse}
              disabled={ayat >= (selectedSurahInfo?.verses || 1)}
              className="inline-flex min-h-12 min-w-0 items-center justify-center gap-2 px-3 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 transition-all text-sm font-medium cursor-pointer"
            >
              <span className="whitespace-nowrap">{isEn ? "Next" : "Selanjutnya"}</span><ChevronRight aria-hidden="true" className="size-4 shrink-0" />
            </button>
          </nav>
        </div>
      )}

      {/* Read-through Surah View */}
      {viewMode === "surah" && <SurahReader verses={surahVerses} fontSize={fontSize} isEn={isEn} onBack={() => setViewMode("single")} />}
    </div>
  );
}
