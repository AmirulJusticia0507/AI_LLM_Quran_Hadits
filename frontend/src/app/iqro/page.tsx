"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Volume2,
  Mic,
  MicOff,
  CheckCircle2,
  Eye,
  EyeOff,
  Play,
  Square,
  ChevronRight,
  Sparkles,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { IQRO_VOLUMES, type IqroItem } from "@/data/iqro";
import { useLanguage } from "@/context/LanguageContext";

const PROGRESS_STORAGE_KEY = "iqro_completed_lessons";

type SpeechRecognitionResultItem = {
  transcript: string;
};

type SpeechRecognitionEventLike = {
  results: ArrayLike<ArrayLike<SpeechRecognitionResultItem>>;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function normalizeArabicForMatch(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

export default function IqroPage() {
  const { language } = useLanguage();
  const isEn = language === "en";

  const [activeVolumeNum, setActiveVolumeNum] = useState(1);
  const [activeLessonIndex, setActiveLessonIndex] = useState(0);
  const [showLatin, setShowLatin] = useState(true);
  const [speechRate, setSpeechRate] = useState<number>(0.85);
  const [speakingItemKey, setSpeakingItemKey] = useState<string | null>(null);
  const [isPlayingAll, setIsPlayingAll] = useState(false);

  // Mic / speech recognition state
  const [listeningKey, setListeningKey] = useState<string | null>(null);
  const [practiceResults, setPracticeResults] = useState<
    Record<string, { matched: boolean; heard: string }>
  >({});
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const playAllCancelledRef = useRef(false);

  const [completedLessons, setCompletedLessons] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const activeVolume = useMemo(
    () => IQRO_VOLUMES.find((v) => v.volume === activeVolumeNum) ?? IQRO_VOLUMES[0],
    [activeVolumeNum]
  );

  const activeLesson =
    activeVolume.lessons[activeLessonIndex] ?? activeVolume.lessons[0];

  useEffect(() => {
    return () => {
      playAllCancelledRef.current = true;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      recognitionRef.current?.stop();
    };
  }, []);

  const stopAllAudio = () => {
    playAllCancelledRef.current = true;
    setIsPlayingAll(false);
    setSpeakingItemKey(null);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakArabic = (text: string, key: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeechNotice(
        isEn
          ? "Browser speech synthesis is unavailable on this device."
          : "Fitur suara browser tidak tersedia di perangkat ini."
      );
      return;
    }

    stopAllAudio();
    setSpeechNotice(null);

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ar-SA";
    utterance.rate = speechRate;

    const voices = window.speechSynthesis.getVoices();
    const arabicVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
    if (arabicVoice) utterance.voice = arabicVoice;

    setSpeakingItemKey(key);
    utterance.onend = () => setSpeakingItemKey(null);
    utterance.onerror = () => setSpeakingItemKey(null);
    window.speechSynthesis.speak(utterance);
  };

  const playAllItems = () => {
    if (isPlayingAll) {
      stopAllAudio();
      return;
    }
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeechNotice(
        isEn
          ? "Browser speech synthesis is unavailable on this device."
          : "Fitur suara browser tidak tersedia di perangkat ini."
      );
      return;
    }

    window.speechSynthesis.cancel();
    playAllCancelledRef.current = false;
    setIsPlayingAll(true);
    setSpeechNotice(null);

    const voices = window.speechSynthesis.getVoices();
    const arabicVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
    const items = activeLesson.items;

    const speakNext = (idx: number) => {
      if (playAllCancelledRef.current || idx >= items.length) {
        setIsPlayingAll(false);
        setSpeakingItemKey(null);
        return;
      }

      const key = `${activeLesson.id}-${idx}`;
      setSpeakingItemKey(key);

      const utterance = new SpeechSynthesisUtterance(items[idx].arabic);
      utterance.lang = "ar-SA";
      utterance.rate = speechRate;
      if (arabicVoice) utterance.voice = arabicVoice;

      utterance.onend = () => {
        if (!playAllCancelledRef.current) {
          setTimeout(() => speakNext(idx + 1), 350);
        }
      };
      utterance.onerror = () => {
        setIsPlayingAll(false);
        setSpeakingItemKey(null);
      };
      window.speechSynthesis.speak(utterance);
    };

    speakNext(0);
  };

  const startMicPractice = (item: IqroItem, key: string) => {
    if (listeningKey === key) {
      recognitionRef.current?.stop();
      setListeningKey(null);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Recognition) {
      setSpeechNotice(
        isEn
          ? "Voice check requires Chrome/Edge with microphone support. You can still use Audio playback and Self-Check mode."
          : "Uji suara mikrofon membutuhkan browser Chrome/Edge. Anda tetap bisa memakai tombol Dengarkan & mode Sembunyikan Latin."
      );
      return;
    }

    stopAllAudio();
    recognitionRef.current?.stop();
    setSpeechNotice(null);

    const recognition = new Recognition();
    recognition.lang = "ar-SA";
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;

    recognition.onresult = (event) => {
      const targetNorm = normalizeArabicForMatch(item.arabic).replace(/\s+/g, "");
      const alternatives = Array.from(event.results[0] ?? []);
      const bestTranscript = alternatives[0]?.transcript ?? "";

      const matched = alternatives.some((alt) => {
        const heardNorm = normalizeArabicForMatch(alt.transcript).replace(/\s+/g, "");
        return (
          heardNorm.length > 0 &&
          (heardNorm === targetNorm ||
            heardNorm.includes(targetNorm) ||
            targetNorm.includes(heardNorm))
        );
      });

      setPracticeResults((prev) => ({
        ...prev,
        [key]: { matched, heard: bestTranscript },
      }));
      setListeningKey(null);
    };

    recognition.onerror = () => {
      setListeningKey(null);
      setSpeechNotice(
        isEn
          ? "Microphone could not hear clearly. Please check mic permission and try again."
          : "Mikrofon tidak menangkap suara dengan jelas. Pastikan izin mikrofon aktif lalu coba lagi."
      );
    };

    recognition.onend = () => {
      setListeningKey((prev) => (prev === key ? null : prev));
    };

    recognitionRef.current = recognition;
    setListeningKey(key);
    recognition.start();
  };

  const toggleLessonComplete = (lessonId: string) => {
    setCompletedLessons((prev) => {
      const next = prev.includes(lessonId)
        ? prev.filter((id) => id !== lessonId)
        : [...prev, lessonId];
      try {
        localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const resetProgress = () => {
    setCompletedLessons([]);
    setPracticeResults({});
    try {
      localStorage.removeItem(PROGRESS_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleSelectVolume = (volumeNum: number) => {
    stopAllAudio();
    setActiveVolumeNum(volumeNum);
    setActiveLessonIndex(0);
  };

  const handleSelectLesson = (index: number) => {
    stopAllAudio();
    setActiveLessonIndex(index);
  };

  const totalLessonsCount = IQRO_VOLUMES.reduce(
    (sum, vol) => sum + vol.lessons.length,
    0
  );
  const completedCount = completedLessons.length;
  const isCurrentLessonDone = completedLessons.includes(activeLesson.id);

  const hasNextLesson = activeLessonIndex < activeVolume.lessons.length - 1;
  const hasNextVolume = activeVolumeNum < 6;

  const goToNextStep = () => {
    stopAllAudio();
    if (hasNextLesson) {
      setActiveLessonIndex((prev) => prev + 1);
    } else if (hasNextVolume) {
      setActiveVolumeNum((prev) => prev + 1);
      setActiveLessonIndex(0);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <header className="rounded-3xl bg-linear-to-br from-emerald-800 via-teal-900 to-emerald-950 p-6 sm:p-10 text-white space-y-4 shadow-xl shadow-emerald-900/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-700/60 text-xs font-semibold tracking-wider text-emerald-200">
            <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
            <span>{isEn ? "IQRO 1–6 PRACTICE" : "Praktik BACA IQRO 1–6"}</span>
          </div>
          <div className="text-xs font-semibold px-3 py-1 rounded-full bg-white/10 text-emerald-100">
            {isEn
              ? `Progress: ${completedCount}/${totalLessonsCount} lessons`
              : `Progres: ${completedCount}/${totalLessonsCount} pelajaran`}
          </div>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          {isEn
            ? "Interactive Iqro 1–6 Reading Practice"
            : "Praktik Baca Iqro 1 sampai 6 Interaktif"}
        </h1>
        <p className="text-emerald-100 text-sm sm:text-base leading-relaxed max-w-3xl">
          {isEn
            ? "Learn to read the Qur'an step by step from single Fathah letters (Iqro 1) to complete Tajweed and verse recitation (Iqro 6) with audio pronunciation and voice practice."
            : "Belajar membaca Al-Qur'an secara bertahap dari huruf tunggal berharakat Fathah (Iqro 1) hingga kaidah Tajwid lengkap dan ayat Al-Qur'an (Iqro 6), dilengkapi audio pelafalan & latihan suara."}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-emerald-200">
          <Link
            href="/hijaiyah"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isEn ? "Review 29 Hijaiyah Letters" : "Pelajari 29 Huruf Hijaiyah"}</span>
          </Link>
          <Link
            href="/tajweed"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors"
          >
            <span>{isEn ? "Tajweed Guide" : "Materi Tajwid"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          {completedCount > 0 && (
            <button
              type="button"
              onClick={resetProgress}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-emerald-100 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isEn ? "Reset Progress" : "Reset Progres"}</span>
            </button>
          )}
        </div>
      </header>

      {/* Iqro 1 - 6 Volume Selector */}
      <section aria-label={isEn ? "Select Iqro Volume" : "Pilih Jilid Iqro"} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {IQRO_VOLUMES.map((vol) => {
          const isActive = vol.volume === activeVolumeNum;
          const volDone = vol.lessons.filter((l) =>
            completedLessons.includes(l.id)
          ).length;
          return (
            <button
              key={vol.volume}
              type="button"
              onClick={() => handleSelectVolume(vol.volume)}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                isActive
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-600/20"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-400 text-slate-800 dark:text-slate-100"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-sm font-extrabold">Iqro {vol.volume}</span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    isActive
                      ? "bg-white/20 text-white"
                      : volDone === vol.lessons.length
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {volDone}/{vol.lessons.length}
                </span>
              </div>
              <p
                className={`text-xs line-clamp-2 ${
                  isActive ? "text-emerald-50" : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {isEn ? vol.levelEn : vol.level}
              </p>
            </button>
          );
        })}
      </section>

      {/* Active Volume Summary + Lesson Tabs */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm">
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            {isEn ? activeVolume.titleEn : activeVolume.title}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {isEn ? activeVolume.descriptionEn : activeVolume.description}
          </p>
          <ul className="grid sm:grid-cols-3 gap-2 pt-2">
            {(isEn ? activeVolume.focusPointsEn : activeVolume.focusPoints).map(
              (point, idx) => (
                <li
                  key={idx}
                  className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-100 dark:border-slate-800"
                >
                  • {point}
                </li>
              )
            )}
          </ul>
        </div>

        {/* Lesson Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          {activeVolume.lessons.map((lesson, idx) => {
            const isSelected = idx === activeLessonIndex;
            const isDone = completedLessons.includes(lesson.id);
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => handleSelectLesson(idx)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {isDone && (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${
                      isSelected ? "text-emerald-200" : "text-emerald-600"
                    }`}
                  />
                )}
                <span>{isEn ? lesson.titleEn : lesson.title}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Practice Controls & Lesson Items */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 p-4">
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
              {isEn ? activeLesson.titleEn : activeLesson.title}
            </p>
            <p className="text-xs text-amber-800 dark:text-amber-300">
              💡 {isEn ? activeLesson.tipEn : activeLesson.tip}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Speed toggle */}
            <button
              type="button"
              onClick={() => setSpeechRate((r) => (r < 0.75 ? 0.85 : 0.65))}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 cursor-pointer"
              title={isEn ? "Toggle audio speed" : "Ubah kecepatan suara"}
            >
              {speechRate < 0.75
                ? isEn
                  ? "Speed: Slow"
                  : "Kecepatan: Pelan"
                : isEn
                  ? "Speed: Normal"
                  : "Kecepatan: Normal"}
            </button>

            {/* Show/Hide Latin */}
            <button
              type="button"
              onClick={() => setShowLatin((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 cursor-pointer"
            >
              {showLatin ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>{isEn ? "Hide Latin" : "Sembunyikan Latin"}</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>{isEn ? "Show Latin" : "Tampilkan Latin"}</span>
                </>
              )}
            </button>

            {/* Play all */}
            <button
              type="button"
              onClick={playAllItems}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                isPlayingAll
                  ? "bg-rose-600 text-white hover:bg-rose-700"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              {isPlayingAll ? (
                <>
                  <Square className="w-3.5 h-3.5" />
                  <span>{isEn ? "Stop" : "Berhenti"}</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>{isEn ? "Listen All" : "Dengarkan Semua"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {speechNotice && (
          <div className="rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-4 py-2.5 text-xs">
            {speechNotice}
          </div>
        )}

        {/* Practice Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeLesson.items.map((item, idx) => {
            const itemKey = `${activeLesson.id}-${idx}`;
            const isSpeaking = speakingItemKey === itemKey;
            const isListening = listeningKey === itemKey;
            const result = practiceResults[itemKey];

            return (
              <div
                key={itemKey}
                className={`rounded-2xl p-5 border transition-all flex flex-col justify-between gap-4 ${
                  isSpeaking
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/30"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-300"
                }`}
              >
                <div className="text-center space-y-2 py-2">
                  <div
                    dir="rtl"
                    lang="ar"
                    className="font-amiri text-3xl sm:text-4xl leading-relaxed text-slate-900 dark:text-white select-none"
                  >
                    {item.arabic}
                  </div>
                  {showLatin ? (
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      {item.latin}
                    </p>
                  ) : (
                    <p className="text-xs italic text-slate-400">
                      {isEn ? "(Self-reading mode)" : "(Mode baca mandiri)"}
                    </p>
                  )}
                  {item.note && (
                    <span className="inline-block text-[11px] px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {item.note}
                    </span>
                  )}
                </div>

                {result && (
                  <div
                    className={`rounded-xl px-3 py-2 text-xs text-center ${
                      result.matched
                        ? "bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200"
                        : "bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200"
                    }`}
                  >
                    {result.matched
                      ? isEn
                        ? "✓ Good pronunciation!"
                        : "✓ Bacaan terdengar tepat!"
                      : isEn
                        ? `Heard: "${result.heard || "-"}" — try again`
                        : `Terdengar: "${result.heard || "-"}" — coba ulangi`}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => speakArabic(item.arabic, itemKey)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{isEn ? "Listen" : "Dengar"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startMicPractice(item, itemKey)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      isListening
                        ? "bg-rose-600 text-white animate-pulse"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="w-3.5 h-3.5" />
                        <span>{isEn ? "Listening..." : "Mendengar..."}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5" />
                        <span>{isEn ? "Practice" : "Praktik"}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Lesson Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
          <button
            type="button"
            onClick={() => toggleLessonComplete(activeLesson.id)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              isCurrentLessonDone
                ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800"
                : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isCurrentLessonDone
                ? isEn
                  ? "Lesson Completed"
                  : "Pelajaran Selesai ✓"
                : isEn
                  ? "Mark Lesson Complete"
                  : "Tandai Selesai"}
            </span>
          </button>

          {(hasNextLesson || hasNextVolume) ? (
            <button
              type="button"
              onClick={goToNextStep}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <span>
                {hasNextLesson
                  ? isEn
                    ? "Next Lesson"
                    : "Pelajaran Berikutnya"
                  : isEn
                    ? `Continue to Iqro ${activeVolumeNum + 1}`
                    : `Lanjut ke Iqro ${activeVolumeNum + 1}`}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <Link
              href="/lanjutan-iqro-6"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
            >
              <span>
                {isEn
                  ? "Continue to Post-Iqro 6 (Gharib & Tartil)"
                  : "Lanjut ke Materi Pasca-Iqro 6 (Gharib & Tartil)"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
