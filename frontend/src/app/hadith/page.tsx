"use client";

import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import Link from "next/link";
import { KITAB } from "@/app/api/hadith/route";
import { arbainHighlights } from "@/data/arbain-highlights";
import { useLanguage } from "@/context/LanguageContext";
import ReadingReminder from "@/components/ReadingReminder";
import { 
  ScrollText, 
  Search, 
  Copy, 
  Check, 
  Share2,
  Bookmark, 
  BookmarkCheck, 
  Shuffle,
  ChevronLeft,
  ChevronRight,
  BookOpen
} from "lucide-react";

function splitHadithTranslation(text: string): {
  matan: string;
  explanation: string | null;
} {
  const match = text.match(/\s*\bKeterangan\s*:\s*/i);
  if (!match || match.index === undefined) {
    return { matan: text.trim(), explanation: null };
  }
  const matan = text.slice(0, match.index).trim();
  const explanation = text.slice(match.index + match[0].length).trim();
  if (!matan || !explanation) {
    return { matan: text.trim(), explanation: null };
  }
  return { matan, explanation };
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/(?:\s*\u00a0\s*|\n{2,})/)
    .map((p) => p.trim())
    .filter(Boolean);
}
function firstCompleteSentence(text: string): string | null {
  const normalized = text.replace(/\s+/g, " ").trim();
  const end = normalized.search(/[.!?](?:[”"']|\s|$)/);
  if (end < 0) return null;
  return normalized.slice(0, end + 1).trim() || null;
}

function deriveHadithHighlight(kitab: string, result: HadithResult): { excerpt: string; purpose: string } | undefined {
  if (kitab === "arbain-nawawi") return undefined;
  const matan = result.terjemahan.split(/\s*\bKeterangan\s*:\s*/i, 1)[0]?.trim();
  if (!matan) return undefined;
  const quoted = matan.match(/[“"]\s*([^“”"]{24,}?)\s*[”"]/);
  let excerpt = quoted?.[1]?.trim() || "";
  if (!excerpt) {
    const speeches = [...matan.matchAll(/\b(?:bersabda|menjawab|melarang|memerintahkan)\s*:?\s*/gi)];
    for (const speech of speeches) {
      if (speech.index === undefined) continue;
      let response = matan.slice(speech.index + speech[0].length);
      const nextSpeaker = response.search(/\s+(?=(?:Mereka|Orang itu|Orang-orang|Beliau|Maka beliau|Rasulullah|Nabi)\b[^.!?]{0,50}\b(?:berkata|bersabda|menjawab|bertanya))/i);
      if (nextSpeaker > 0) response = response.slice(0, nextSpeaker).trim();
      const sourceStart = response.search(/\s+(?:Diriwayatkan|Riwayat|HR\.|Muttafaq|Dikeluarkan|Hadits dikeluarkan|Menurut Imam|Derajat Hadits)\b/i);
      if (sourceStart > 0) response = response.slice(0, sourceStart).trim();
      const candidate = firstCompleteSentence(response) || (response.length <= 420 ? response : "");
      if (candidate.length >= 24) { excerpt = candidate; break; }
    }
  }
  if (!excerpt) {
    const colon = matan.indexOf(":");
    let passage = colon > 0 && colon < 260 ? matan.slice(colon + 1).trim() : matan;
    const sourceStart = passage.search(/\s+(?:Diriwayatkan|Riwayat|HR\.|Muttafaq|Dikeluarkan|Hadits dikeluarkan|Menurut Imam|Derajat Hadits)\b/i);
    if (sourceStart > 0) passage = passage.slice(0, sourceStart).trim();
    excerpt = firstCompleteSentence(passage) || (passage.length <= 420 ? passage : "");
  }
  if (excerpt.length > 420) {
    const sentence = firstCompleteSentence(excerpt);
    if (sentence) excerpt = sentence;
    else { const comma = excerpt.indexOf(","); excerpt = comma > 30 && comma <= 420 ? excerpt.slice(0, comma).trim() : ""; }
  }
  if (!excerpt || !matan.includes(excerpt)) return undefined;
  const chapter = result.bab?.trim() || "";
  const topic = chapter.length <= 180 && !/^(?:Dari |Anas |Abu |Aisyah )/i.test(chapter) ? chapter : "";
  const purpose = topic
    ? `Bab "${topic}" memberi konteks tema riwayat ini. Petikan yang digarisbawahi diambil dari matan; baca bersama seluruh riwayat dan keterangannya.`
    : "Petikan yang digarisbawahi diambil dari matan sebagai pokok riwayat. Baca bersama teks lengkap dan konteksnya; catatan ini bukan penetapan hukum.";
  return { excerpt, purpose };
}

interface HadithResult {
  status: string;
  kitab: string;
  nomor: number;
  teks_arab: string;
  terjemahan: string;
  bab?: string | null;
  nomor_bab?: number | null;
  nomor_dalam_bab?: number | null;
}

// Jumlah hadits mengikuti sumber data (hadis-api-id), dipakai bersama dengan
// route /api/hadith supaya nomor yang diterima selalu bisa diambil.
const TAGS: { id: string; tag: string }[] = [
  { id: "bukhari", tag: "Sahih Utama" },
  { id: "muslim", tag: "Sahih Utama" },
  { id: "tirmidzi", tag: "Sunan" },
  { id: "abu-dawud", tag: "Sunan" },
  { id: "nasai", tag: "Sunan" },
  { id: "ibnu-majah", tag: "Sunan" },
  { id: "ahmad", tag: "Musnad" },
  { id: "malik", tag: "Muwatta" },
  { id: "darimi", tag: "Sunan" },
];

const TAG_EN: Record<string, string> = {
  "Sahih Utama": "Primary Sahih",
  "Sunan": "Sunan",
  "Musnad": "Musnad",
  "Muwatta": "Muwatta",
  "Adab & Akhlak": "Manners & Ethics",
  "Hadits Pokok": "Core Hadith",
  "Fiqih Hadits": "Hadith Fiqh",
};

const KITAB_LIST = [
  ...TAGS.map(({ id, tag }) => ({ id, name: KITAB[id].name, maxHadith: KITAB[id].max, tag })),
  { id: "riyadhus-shalihin", name: "Riyadhus Shalihin", maxHadith: 1903, tag: "Adab & Akhlak" },
  { id: "arbain-nawawi", name: "Arba'in An-Nawawi", maxHadith: 42, tag: "Hadits Pokok" },
  { id: "musnad-syafii", name: "Musnad Asy-Syafi'i", maxHadith: 1800, tag: "Musnad" },
  { id: "bulughul-maram", name: "Bulughul Maram", maxHadith: 1323, tag: "Fiqih Hadits" },
];

/**
 * Turns fetch/HTTP failures into a message a reader can act on.
 */
function friendlyError(err: unknown, fallback: string, offlineHint: string, isEn: boolean) {
  if (typeof navigator !== "undefined" && !navigator.onLine) return offlineHint;
  if (err instanceof TypeError) {
    return isEn
      ? "Unable to connect to server. Check your internet connection and try again."
      : "Tidak dapat menghubungi server. Periksa koneksi internet lalu coba lagi.";
  }
  if (err instanceof Error && /failed to fetch|networkerror|load failed/i.test(err.message)) {
    return isEn
      ? "Unable to connect to server. Check your internet connection and try again."
      : "Tidak dapat menghubungi server. Periksa koneksi internet lalu coba lagi.";
  }
  return err instanceof Error && err.message ? err.message : fallback;
}

export default function HadithPage() {
  const { language } = useLanguage();
  const isEn = language === "en";

  const [kitab, setKitab] = useState("bukhari");
  const [nomor, setNomor] = useState(1);
  const [result, setResult] = useState<HadithResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [fontSize, setFontSize] = useState(2.0);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [bookmarkedHadiths, setBookmarkedHadiths] = useState<HadithResult[]>([]);
  const [keyword, setKeyword] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<{
    number: number;
    arab: string;
    id: string;
    bab?: string | null;
    nomor_bab?: number | null;
    nomor_dalam_bab?: number | null;
  }[]>([]);
  const [searchMeta, setSearchMeta] = useState<{ scanned: number; total: number; partial: boolean } | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const selectedKitab = KITAB_LIST.find((k) => k.id === kitab) || KITAB_LIST[0];

  const fetchHadith = async (targetKitab = kitab, targetNomor = nomor) => {
    setLoading(true);
    setResult(null);
    setCopied(false);

    try {
      const res = await fetch(`/api/hadith`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kitab: targetKitab, nomor: targetNomor }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data || data.status === "error") {
        throw new Error(data?.message || data?.detail || (isEn ? "Hadith not found" : "Hadits tidak ditemukan"));
      }

      setResult(data);

      const savedBookmarks: string[] = JSON.parse(localStorage.getItem("hadith_bookmarks") || "[]");
      const bookmarkKey = `${targetKitab}:${targetNomor}`;
      setIsBookmarked(savedBookmarks.includes(bookmarkKey));

    } catch (err: unknown) {
      const errorMessage = friendlyError(
        err,
        isEn ? "Failed to retrieve hadith data" : "Gagal mengambil data hadits",
        isEn ? "You are offline. Hadith requires an internet connection." : "Anda sedang offline. Hadits membutuhkan koneksi internet.",
        isEn
      );
      Swal.fire({
        icon: "error",
        title: isEn ? "Failed" : "Gagal",
        text: errorMessage,
        confirmButtonColor: "#059669",
        customClass: {
          popup: "rounded-2xl dark:bg-slate-900 dark:text-white border dark:border-slate-800"
        }
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const k = params.get("kitab") || "";
    const n = Number(params.get("nomor"));
    if (!KITAB_LIST.some(item => item.id === k) || !Number.isInteger(n) || n < 1) return;
    const timer = window.setTimeout(() => {
      setKitab(k);
      setNomor(n);
      void fetchHadith(k, n);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getRandomHadith = () => {
    const randomNum = Math.floor(Math.random() * (selectedKitab.maxHadith || 100)) + 1;
    setNomor(randomNum);
    fetchHadith(kitab, randomNum);
  };

  const searchKeyword = async () => {
    if (!keyword.trim() || searching) return;
    setSearching(true);
    setHasSearched(false);
    setSearchResults([]);
    setSearchMeta(null);
    try {
      const res = await fetch(`/api/hadith/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kitab, keyword: keyword.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || data.status === "error") {
        throw new Error(data?.message || data?.detail || (isEn ? "Search failed" : "Pencarian gagal"));
      }
      setSearchResults(data.matches ?? []);
      setSearchMeta({ scanned: data.scanned, total: data.total, partial: data.partial });
      setHasSearched(true);
    } catch (err: unknown) {
      Swal.fire({
        icon: "error",
        title: isEn ? "Failed" : "Gagal",
        text: friendlyError(
          err,
          isEn ? "Search failed" : "Pencarian gagal",
          isEn ? "You are offline. Hadith search requires an internet connection." : "Anda sedang offline. Pencarian hadits membutuhkan koneksi internet.",
          isEn
        ),
        confirmButtonColor: "#059669",
        customClass: {
          popup: "rounded-2xl dark:bg-slate-900 dark:text-white border dark:border-slate-800"
        }
      });
    } finally {
      setSearching(false);
    }
  };

  const openSearchResult = (nomorHadits: number) => {
    setNomor(nomorHadits);
    fetchHadith(kitab, nomorHadits);
  };

  const goPrevHadith = () => {
    if (nomor > 1) {
      setNomor(nomor - 1);
      fetchHadith(kitab, nomor - 1);
    }
  };

  const goNextHadith = () => {
    if (nomor < selectedKitab.maxHadith) {
      setNomor(nomor + 1);
      fetchHadith(kitab, nomor + 1);
    }
  };

  const copyHadith = () => {
    if (!result) return;
    const textToCopy = `${result.kitab} - ${isEn ? "Hadith No." : "Hadits No."} ${result.nomor}\n\n${result.teks_arab}\n\n${isEn ? "Translation" : "Terjemahan"}:\n"${result.terjemahan}"`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareHadith = async () => {
    if (!result) return;
    const title = `${result.kitab} - ${isEn ? "Hadith No." : "Hadits No."} ${result.nomor}`;
    const text = `${title}\n\n${result.teks_arab}\n\n${isEn ? "Translation" : "Terjemahan"}: ${result.terjemahan}`;
    const url = `${window.location.origin}/hadith?kitab=${encodeURIComponent(kitab)}&nomor=${result.nomor}`;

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
      await Swal.fire({ toast: true, position: "top-end", icon: "success", title: isEn ? "Hadith and link copied" : "Hadits dan tautan disalin", showConfirmButton: false, timer: 1800 });
    } catch {
      await Swal.fire({ icon: "error", title: isEn ? "Unable to share" : "Gagal membagikan", text: isEn ? "Your browser could not open sharing or copy the link." : "Browser tidak dapat membuka menu berbagi atau menyalin tautan." });
    }
  };

  const toggleBookmark = () => {
    if (!result) return;
    const bookmarkKey = `${result.kitab}:${result.nomor}`;
    const savedBookmarks: string[] = JSON.parse(localStorage.getItem("hadith_bookmarks") || "[]");

    let updated: string[];
    if (savedBookmarks.includes(bookmarkKey)) {
      updated = savedBookmarks.filter((k) => k !== bookmarkKey);
      setIsBookmarked(false);
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "info",
        title: isEn ? "Hadith removed from bookmarks" : "Hadits dihapus dari bookmark",
        showConfirmButton: false,
        timer: 1500,
      });
    } else {
      updated = [...savedBookmarks, bookmarkKey];
      setIsBookmarked(true);
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: isEn ? "Hadith saved to bookmarks!" : "Hadits disimpan ke bookmark!",
        showConfirmButton: false,
        timer: 1500,
      });
    }
    localStorage.setItem("hadith_bookmarks", JSON.stringify(updated));
  };

  const loadBookmarks = async () => {
    let savedKeys: string[] = [];
    try {
      savedKeys = JSON.parse(localStorage.getItem("hadith_bookmarks") || "[]");
    } catch {
      savedKeys = [];
    }
    if (savedKeys.length === 0) {
      setBookmarkedHadiths([]);
      setShowBookmarks(true);
      return;
    }

    const hadiths: HadithResult[] = [];
    let missing = 0;
    for (const key of savedKeys) {
      const [k, n] = key.split(":");
      try {
        const res = await fetch(`/api/hadith`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kitab: k, nomor: Number(n) }),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.status === "success") hadiths.push(data);
        else missing += 1;
      } catch {
        missing += 1;
      }
    }
    setBookmarkedHadiths(hadiths);
    setShowBookmarks(true);
    if (missing > 0) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "info",
        title: isEn ? `${missing} bookmarks failed to load` : `${missing} bookmark gagal dimuat`,
        showConfirmButton: false,
        timer: 2800,
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <ReadingReminder />
      <Link href="/matan" className="block rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-5 text-emerald-800 dark:text-emerald-200 hover:underline">
        <span className="block font-bold">{isEn ? "Read Matan Books →" : "Baca Matan Kitab →"}</span>
        <span className="block text-sm mt-1">
          {isEn
            ? "Arba'in An-Nawawi and Bulughul Maram, with keyword search and section browsing."
            : "Arba’in Nawawi dan Bulughul Maram, dengan pencarian serta pilihan bagian kitab."}
        </span>
      </Link>
      
      {/* Banner Header */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-teal-900 via-emerald-800 to-slate-900 text-white p-6 md:p-8 shadow-xl shadow-teal-950/20">
        <div className="absolute top-0 right-0 -mr-10 -mt-10 w-60 h-60 bg-teal-400/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-teal-300 text-xs font-semibold uppercase tracking-wider mb-2">
              <ScrollText className="w-4 h-4" /> {isEn ? "Digital Kutubut Tis'ah" : "Kutubut Tis'ah Digital"}
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              {isEn ? "Hadith Collections Search" : "Pencarian Kitab Hadits"}
            </h1>
            <p className="text-sm text-teal-100/80 mt-1 max-w-xl">
              {isEn
                ? "Explore narrations from the 9 Major Hadith Compilers complete with Arabic text and translations."
                : "Telusuri riwayat 9 Perawi Kitab Hadits Utama lengkap dengan teks Arab dan terjemahan Indonesia."}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadBookmarks}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/10 text-white text-xs font-bold transition-all cursor-pointer"
            >
              <Bookmark className="w-4 h-4" /> Bookmark
            </button>
            <button
              onClick={getRandomHadith}
              disabled={loading}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/10 text-white text-xs font-bold transition-all active:scale-95 shrink-0 cursor-pointer"
            >
              <Shuffle className="w-4 h-4 text-teal-300" />
              <span>{isEn ? "Random Hadith" : "Hadits Acak"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bookmarks View */}
      {showBookmarks && (
        <div className="glass-card rounded-3xl p-6 shadow-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-amber-500" /> {isEn ? "Hadith Bookmarks" : "Bookmark Hadits"}
            </h2>
            <button onClick={() => setShowBookmarks(false)} className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer">
              {isEn ? "Close" : "Tutup"}
            </button>
          </div>
          {bookmarkedHadiths.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">{isEn ? "No saved bookmarks yet." : "Belum ada bookmark tersimpan."}</p>
          ) : (
            <div className="space-y-3">
              {bookmarkedHadiths.map((h, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setKitab(h.kitab);
                    setNomor(h.nomor);
                    setResult(h);
                    setShowBookmarks(false);
                  }}
                  className="w-full text-left p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 hover:border-teal-500/50 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-bold">{h.kitab}</span>
                    <span className="text-[10px] text-slate-500">{isEn ? `Hadith #${h.nomor}` : `Hadits #${h.nomor}`}</span>
                  </div>
                  <p className="arabic-text text-right text-lg text-slate-800 dark:text-teal-100 line-clamp-2">{h.teks_arab}</p>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-1">{h.terjemahan}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Kitab Selector Grid */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
          {isEn ? "📚 Select Hadith Compiler Book:" : "📚 Pilih Kitab Perawi:"}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 gap-3">
          {KITAB_LIST.map((k) => (
            <button
              key={k.id}
              onClick={() => {
                setKitab(k.id);
                setNomor(1);
                fetchHadith(k.id, 1);
              }}
              className={`p-3.5 rounded-2xl text-left transition-all border flex flex-col justify-between cursor-pointer ${
                kitab === k.id
                  ? "bg-linear-to-br from-emerald-600 to-teal-600 text-white border-emerald-500 shadow-lg shadow-emerald-600/20"
                  : "bg-white dark:bg-slate-900/90 text-slate-800 dark:text-slate-200 border-slate-200/80 dark:border-slate-800 hover:border-emerald-500/50"
              }`}
            >
              <div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  kitab === k.id
                    ? "bg-white/20 text-white"
                    : "bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400"
                }`}>
                  {isEn ? (TAG_EN[k.tag] || k.tag) : k.tag}
                </span>
                <h3 className="font-bold text-sm mt-1.5 line-clamp-1">{k.name}</h3>
              </div>
              <p className={`text-[11px] mt-2 ${kitab === k.id ? "text-emerald-100" : "text-slate-400 dark:text-slate-500"}`}>
                {isEn
                  ? `Max: ${k.maxHadith.toLocaleString("en-US")} Hadiths`
                  : `Maks: ${k.maxHadith.toLocaleString("id-ID")} Hadits`}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Pencarian Kata Kunci */}
      <div className="glass-card rounded-3xl p-6 shadow-xl space-y-4 bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100">
        <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
          {isEn ? "🔍 Search by Keyword " : "🔍 Cari Berdasarkan Kata Kunci "}
          <span className="normal-case font-normal">
            ({isEn ? `in book ${selectedKitab.name}` : `di kitab ${selectedKitab.name}`})
          </span>
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            searchKeyword();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={isEn ? "e.g. intention, prayer, fasting…" : "mis. niat, shalat, puasa…"}
            disabled={searching}
            className="flex-1 min-w-0 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={searching || !keyword.trim()}
            className="px-5 py-3 bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-2xl shadow-lg shadow-emerald-600/25 disabled:opacity-50 transition-all active:scale-95 font-bold text-sm flex items-center gap-2 cursor-pointer shrink-0"
          >
            {searching ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">
              {searching ? (isEn ? "Searching…" : "Mencari…") : (isEn ? "Search" : "Cari")}
            </span>
          </button>
        </form>

        {hasSearched && (
          <div className="space-y-3 animate-in fade-in duration-300">
            {searchMeta && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isEn ? "Found " : "Ditemukan "}
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{searchResults.length}</span>
                {isEn ? " hadiths" : " hadits"}
                {" "}• {isEn ? "scanned " : "dipindai "}
                {searchMeta.scanned.toLocaleString(isEn ? "en-US" : "id-ID")}
                {isEn ? " of " : " dari "}
                {selectedKitab.maxHadith.toLocaleString(isEn ? "en-US" : "id-ID")}
                {isEn ? " hadiths" : " hadits"}
                {searchMeta.partial && (isEn
                  ? " (partial results — staged search, filter per book for complete results)"
                  : " (hasil parsial — cakupan bertahap, saring per kitab untuk hasil lebih lengkap)")}
              </p>
            )}
            {searchResults.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">
                {isEn
                  ? `Not found in the first ${searchMeta?.scanned.toLocaleString("en-US")} hadiths. Try another keyword or compiler.`
                  : `Tidak ditemukan di ${searchMeta?.scanned.toLocaleString("id-ID")} hadits pertama. Coba kata kunci lain atau kitab lain.`}
              </p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {searchResults.map((h) => (
                  <button
                    key={h.number}
                    onClick={() => openSearchResult(h.number)}
                    className="w-full text-left p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 hover:border-emerald-500/50 transition-all cursor-pointer"
                  >
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      {selectedKitab.name} • {isEn ? "Hadith" : "Hadits"} #{h.number}
                    </span>
                    {h.bab && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        {isEn ? "Chapter" : "Bab"} {h.nomor_bab}: {h.bab}
                      </p>
                    )}
                    <p className="arabic-text text-right text-lg text-slate-800 dark:text-teal-100 line-clamp-2 mt-1">{h.arab}</p>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{h.id}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Form Controls */}
      <div className="glass-card rounded-3xl p-6 shadow-xl space-y-4 bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="w-full sm:w-auto">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              {isEn ? "Selected Book:" : "Kitab Terpilih:"}
            </span>
            <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
              {selectedKitab.name}
            </span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
              {isEn ? "Hadith Number:" : "Nomor Hadits:"}
            </label>
            <button
              type="button"
              onClick={() => setNomor((prev) => Math.max(1, prev - 1))}
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center text-base cursor-pointer"
            >
              -
            </button>
            <input
              type="number"
              min={1}
              max={selectedKitab.maxHadith}
              value={nomor}
              onChange={(e) => setNomor(Math.max(1, Number(e.target.value)))}
              className="w-24 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-center focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={() => setNomor((prev) => Math.min(selectedKitab.maxHadith, prev + 1))}
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center text-base cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        <button
          onClick={() => fetchHadith()}
          disabled={loading}
          className="w-full py-3.5 bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-2xl shadow-lg shadow-emerald-600/20 font-bold text-sm disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              {isEn ? "Loading Hadith..." : "Memuat Hadits..."}
            </span>
          ) : (
            <>
              <Search className="w-4 h-4" />
              <span>{isEn ? `Search Hadith #${nomor}` : `Cari Hadits #${nomor}`}</span>
            </>
          )}
        </button>
      </div>

      {/* Result Display Box */}
      {result && (
        <div className="glass-card rounded-3xl p-6 md:p-8 shadow-2xl space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300 border-2 border-teal-500/30 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100">
          
          {/* Header Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="px-4 py-1.5 rounded-full bg-teal-600 dark:bg-teal-500 text-white font-bold text-xs shadow-md shadow-teal-600/20">
                {result.kitab}
              </span>
              <span className="px-3 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-semibold text-xs border border-emerald-300/40 dark:border-emerald-700/50">
                {isEn ? `Hadith #${result.nomor}` : `Hadits #${result.nomor}`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                <button
                  onClick={() => setFontSize((prev) => Math.max(1.4, prev - 0.2))}
                  className="px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-500 cursor-pointer"
                  title={isEn ? "Decrease text size" : "Kecilkan Teks Arab"}
                >
                  A-
                </button>
                <button
                  onClick={() => setFontSize((prev) => Math.min(3.2, prev + 0.2))}
                  className="px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-500 cursor-pointer"
                  title={isEn ? "Increase text size" : "Besarkan Teks Arab"}
                >
                  A+
                </button>
              </div>

              <button
                onClick={copyHadith}
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-600 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
                title={isEn ? "Copy Hadith Text" : "Salin Teks Hadits"}
              >
                {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              </button>

              <button
                onClick={shareHadith}
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-600 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
                title={isEn ? "Share Hadith" : "Bagikan Hadits"}
              >
                <Share2 className="w-4 h-4" />
              </button>

              <button
                onClick={toggleBookmark}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                  isBookmarked
                    ? "bg-amber-500 text-white border-amber-600 shadow-md shadow-amber-500/20"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:text-amber-500"
                }`}
                title={isEn ? "Save Bookmark" : "Simpan Bookmark"}
              >
                {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {result.bab && (
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              {isEn ? "Chapter" : "Bab"} {result.nomor_bab}: {result.bab}
              {result.nomor_dalam_bab
                ? isEn
                  ? ` • Narration #${result.nomor_dalam_bab} in chapter`
                  : ` • Riwayat ke-${result.nomor_dalam_bab} dalam bab`
                : ""}
            </p>
          )}

          {/* Arabic Hadith Text */}
          <div className="py-6 px-4 bg-teal-50/50 dark:bg-teal-950/40 rounded-2xl border border-teal-500/20 text-right">
            <p className="arabic-text text-slate-900 dark:text-teal-100 font-bold leading-loose tracking-wide" style={{ fontSize: `${fontSize}rem`, lineHeight: `${fontSize * 1.7}rem` }}>
              {result.teks_arab}
            </p>
          </div>

          {/* Translation & Explanation */}
          {(() => {
            if (!result.terjemahan) {
              return (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    {isEn ? "Indonesian Translation:" : "Terjemahan Bahasa Indonesia:"}
                  </span>
                  <p className="text-sm text-slate-500 dark:text-slate-400 italic">
                    {isEn
                      ? "Translation not available from source for this narration."
                      : "Terjemahan tidak tersedia pada sumber untuk riwayat ini."}
                  </p>
                </div>
              );
            }

            const { matan, explanation } = splitHadithTranslation(result.terjemahan);
            const matanParagraphs = splitParagraphs(matan);
            const explanationParagraphs = explanation ? splitParagraphs(explanation) : [];
            const curatedHighlight = kitab === "arbain-nawawi" ? arbainHighlights[result.nomor] : undefined;
            const highlight = curatedHighlight || deriveHadithHighlight(kitab, result);

            return (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                    {isEn ? "Indonesian Translation:" : "Terjemahan Hadits:"}
                  </span>
                  <div className="text-sm md:text-base text-slate-800 dark:text-slate-200 leading-relaxed font-normal bg-white dark:bg-slate-800/90 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-sm space-y-3">
                    {highlight && (
                      <p className="rounded-xl bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                        {isEn
                          ? "The underlined sentence is the selected key passage; the note explains its message."
                          : "Garis bawah menandai kutipan inti; catatan di bawahnya menjelaskan pesan bagian tersebut."}
                      </p>
                    )}
                    {matanParagraphs.map((para, idx) => {
                      const excerptIndex = highlight ? para.indexOf(highlight.excerpt) : -1;
                      const hasHighlight = Boolean(highlight) && excerptIndex >= 0;
                      const before = hasHighlight ? para.slice(0, excerptIndex) : para;
                      const after = hasHighlight && highlight ? para.slice(excerptIndex + highlight.excerpt.length) : "";

                      return (
                        <div key={idx}>
                          <p>
                            {before}
                            {hasHighlight && highlight && (
                              <span className="font-semibold underline decoration-amber-500 decoration-2 underline-offset-4">
                                {highlight.excerpt}
                              </span>
                            )}
                            {after}
                          </p>
                          {hasHighlight && highlight && (
                            <aside className="mt-3 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 p-3 text-sm">
                              <p className="font-bold text-amber-900 dark:text-amber-200">
                                {curatedHighlight
                                  ? isEn ? "Why this passage matters" : "Pesan bagian ini"
                                  : isEn ? "Chapter context" : "Konteks bab"}
                              </p>
                              <p className="mt-1 text-amber-900/90 dark:text-amber-100/90">{highlight.purpose}</p>
                            </aside>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {explanationParagraphs.length > 0 && (
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
                      <BookOpen className="w-3.5 h-3.5" />
                      {isEn ? "Explanation:" : "Penjelasan / Keterangan:"}
                    </span>
                    <div className="text-sm md:text-base text-slate-700 dark:text-slate-300 leading-relaxed font-normal bg-emerald-50/50 dark:bg-emerald-950/25 p-5 rounded-2xl border border-emerald-200/80 dark:border-emerald-800/60 shadow-sm space-y-3">
                      {explanationParagraphs.map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Prev/Next Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200/80 dark:border-slate-800/80">
            <button
              onClick={goPrevHadith}
              disabled={nomor <= 1}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 disabled:opacity-30 transition-all text-sm font-medium cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> {isEn ? "Previous" : "Sebelumnya"}
            </button>
            <span className="text-xs text-slate-500 font-medium">
              {nomor} / {selectedKitab.maxHadith.toLocaleString(isEn ? "en-US" : "id-ID")}
            </span>
            <button
              onClick={goNextHadith}
              disabled={nomor >= selectedKitab.maxHadith}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 disabled:opacity-30 transition-all text-sm font-medium cursor-pointer"
            >
              {isEn ? "Next" : "Selanjutnya"} <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
