"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import Swal from "sweetalert2";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { readChatStream, type ChatStreamEvent } from "@/lib/chat-stream";
import { ensureMessageIds, makeMessage, type Message, type Reference } from "@/lib/chat-message";
import { extractReferences } from "@/lib/references";
import ReferencePanel from "@/components/ReferencePanel";
import OfflineModePanel from "@/components/OfflineModePanel";
import { useWebLLM } from "@/hooks/useWebLLM";
import { useLanguage } from "@/context/LanguageContext";
import {
  Send,
  Trash2,
  Sparkles,
  Bot,
  User,
  Copy,
  Check,
  BookOpen,
  HeartHandshake,
  ScrollText,
  ShieldCheck,
  RefreshCw,
  Lightbulb,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  History,
  Plus,
  Download,
  X,
  Mic,
  ThumbsUp,
  ThumbsDown,
  Share2
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit, timeout = 5000) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeout);
  try { return await fetch(input, { ...init, signal: controller.signal }); }
  finally { window.clearTimeout(timer); }
}

const SUGGESTED_PROMPTS = [
  {
    title: "Keutamaan Surah Al-Kahfi",
    prompt: "Apa saja keutamaan membaca Surah Al-Kahfi pada hari Jumat berdasarkan hadits sahih?",
    category: "Al-Qur'an",
    icon: BookOpen,
  HeartHandshake,
  },
  {
    title: "Hadits Menjaga Lisan",
    prompt: "Tuliskan hadits tentang pentingnya menjaga lisan dan tutur kata yang baik beserta artinya.",
    category: "Hadits",
    icon: ScrollText,
  },
  {
    title: "Tafsir Ringkas Ayat Kursi",
    prompt: "Jelaskan makna dan keagungan Ayat Kursi (Al-Baqarah: 255) dalam ajaran Islam.",
    category: "Tafsir",
    icon: Lightbulb,
  },
  {
    title: "Adab dan Tata Cara Shalat Tahajud",
    prompt: "Bagaimana tata cara shalat Tahajud, waktu terbaik melaksanakannya, dan doa yang dianjurkan?",
    category: "Fiqih & Ibadah",
    icon: ShieldCheck,
  },
  {
    title: "Rukun dan Syarat Sah Nikah",
    prompt: "Jelaskan rukun nikah, syarat saksi dan wali, serta hak mahar bagi istri menurut fiqih Islam.",
    category: "Pernikahan",
    icon: HeartHandshake,
  },
  {
    title: "Hukum Suap (Risywah) & Korupsi",
    prompt: "Bagaimana hukum korupsi (ghulul), suap (risywah), dan gratifikasi dalam Al-Qur'an dan hadits shahih?",
    category: "Integritas & Hukum",
    icon: ShieldCheck,
  },
  {
    title: "Prinsip Muamalah & Hukum Riba",
    prompt: "Jelaskan bahaya riba, perbedaan riba nasi'ah dan fadhl, serta hukum paylater dalam ekonomi syariah.",
    category: "Muamalah & Bisnis",
    icon: BookOpen,
  },
  {
    title: "Titik Kritis Makanan & Halal Lifestyle",
    prompt: "Bagaimana kriteria makanan halalan thayyiban, hukum hewan laut, dan titik kritis gelatin dalam pangan?",
    category: "Pangan Halal",
    icon: Sparkles,
  },
  {
    title: "Keesaan Allah & Kenabian Isa AS",
    prompt: "Jelaskan bukti filosofis dan dalil Al-Qur'an serta komparasi teks Alkitab (Bibel) bahwa Nabi Isa AS adalah nabi dan bukan Tuhan.",
    category: "Perbandingan Agama",
    icon: ScrollText,
  },
  {
    title: "Relativitas Waktu & Sains Al-Qur'an",
    prompt: "Bagaimana penjelasan Al-Qur'an mengenai relativitas waktu (QS. Al-Hajj: 47, QS. Al-Ma'arij: 4), dentuman Big Bang, dan hukum alam (Sunnatullah)?",
    category: "Sains & Kosmologi",
    icon: Sparkles,
  },
  {
    title: "Fase Alam Barzakh & Hari Kiamat",
    prompt: "Jelaskan fase perjalanan ruh manusia mulai dari sakaratul maut, fitnah kubur, tanda kiamat kubra, hingga pengadilan di Padang Mahsyar.",
    category: "Aqidah & Akhirat",
    icon: ShieldCheck,
  },
  {
    title: "Ushul Fiqh & Perbedaan 4 Mazhab",
    prompt: "Jelaskan sumber-sumber dalil hukum Islam (Al-Qur'an, Sunnah, Ijma', Qiyas) dan mengapa 4 mazhab bisa berbeda pendapat?",
    category: "Ushul Fiqh",
    icon: BookOpen,
  },
  {
    title: "Hadits Shahih vs Hadits Palsu",
    prompt: "Bagaimana cara membedakan hadits shahih, dha'if, dan hadits palsu (maudhu') serta ciri-ciri hadits maudhu'?",
    category: "Musthalah Hadits",
    icon: BookOpen,
  },
  {
    title: "Zaman Keemasan Sains Islam",
    prompt: "Bagaimana sejarah kejayaan sains Islam di Baitul Hikmah Baghdad dan tokoh seperti Ibnu Sina dan Al-Khawarizmi?",
    category: "Sejarah Islam",
    icon: BookOpen,
  },
  {
    title: "Metode Parenting Luqman Al-Hakim",
    prompt: "Bagaimana tips mendidik anak dan mengatasi tantangan era digital menurut Al-Qur'an dan Sunnah?",
    category: "Parenting Islami",
    icon: BookOpen,
  },
  {
    title: "Ulumul Qur'an & Asbabun Nuzul",
    prompt: "Bagaimana sejarah pengumpulan Al-Qur'an dan pentingnya asbabun nuzul dalam menafsirkan ayat?",
    category: "Ulumul Qur'an",
    icon: BookOpen,
  },
  {
    title: "Hukum Waris Islam (Faraidh)",
    prompt: "Bagaimana aturan pembagian waris Islam antara Ashabul Furudh dan Ashabah serta filosofi rasio 2:1 pria dan wanita?",
    category: "Hukum Waris",
    icon: BookOpen,
  },
  {
    title: "Etika Digital & Akhlak Medsos",
    prompt: "Bagaimana panduan Islam menjaga lisan dan jempol di media sosial, bahaya ghibah online, dan hukum hak cipta digital?",
    category: "Etika Digital",
    icon: BookOpen,
  },
  {
    title: "Tokoh Muslimah & Fiqh Wanita",
    prompt: "Ceritakan keteladanan Khadijah, Aisyah, dan Nusaibah serta keadilan syariat dalam hak finansial mandiri wanita?",
    category: "Fiqh Wanita",
    icon: BookOpen,
  },
  {
    title: "Maqashid Syari'ah & Piagam Madinah",
    prompt: "Jelaskan 5 tujuan perlindungan syariat Islam (Al-Kulliyatul Khams) dan bagaimana Piagam Madinah mengatur kebebasan beragama?",
    category: "Siyasah Syari'ah",
    icon: BookOpen,
  },
  {
    title: "Fitnah Dajjal & Turunnya Nabi Isa",
    prompt: "Bagaimana ciri-ciri fisik Dajjal menurut hadits shahih, benteng perlindungan surah Al-Kahfi, dan turunnya Nabi Isa AS di Babul Ludd?",
    category: "Akhir Zaman",
    icon: BookOpen,
  },
  {
    title: "Kisah 25 Nabi & Rasul Ulul Azmi",
    prompt: "Bagaimana silsilah 25 Nabi Allah, mukjizat Nabi Ibrahim dan Nabi Musa, serta keteladanan 5 Rasul Ulul Azmi?",
    category: "Kisah Nabi",
    icon: BookOpen,
  },
  {
    title: "Sejarah Islam Nusantara & Walisongo",
    prompt: "Bagaimana metode dakwah kultural Walisongo dan peran ulama pesantren dalam mempertahankan kemerdekaan Indonesia?",
    category: "Islam Nusantara",
    icon: BookOpen,
  },
  {
    title: "10 Sahabat Dijamin Masuk Surga",
    prompt: "Siapa saja 10 sahabat yang dijamin masuk surga, keteladanan Abdurrahman bin Auf dan Abu Ubaidah ibnul Jarrah?",
    category: "Sahabat Nabi",
    icon: BookOpen,
  },
  {
    title: "Fiqh Lingkungan & Ekologi Islam",
    prompt: "Bagaimana pandangan Islam tentang konservasi air, hak satwa, dan anjuran menanam pohon kurma meski kiamat tiba?",
    category: "Fiqh Lingkungan",
    icon: BookOpen,
  },
  {
    title: "Fiqh Dakwah & Komunikasi Persuasif",
    prompt: "Bagaimana 3 metode dakwah Al-Qur'an (Hikmah, Mau'izhah Hasanah, Jidal bil Ahsan) dan etika dialog lintas iman?",
    category: "Fiqh Dakwah",
    icon: BookOpen,
  },
  {
    title: "Malaikat, Jin & Ruqyah Syar'iyyah",
    prompt: "Bagaimana hakikat penciptaan malaikat dan jin, bahaya perdukunan klenik, serta tata cara ruqyah syar'iyyah mandiri sesuai sunnah?",
    category: "Alam Ghaib",
    icon: BookOpen,
  },
  {
    title: "Adab Ikhtilaf & Moderasi Beragama",
    prompt: "Mengapa 4 imam madzhab berbeda pendapat fiqih, bagaimana prinsip Islam Wasathiyyah, dan adab menyikapi khilafiyyah tanpa takfiri?",
    category: "Adab Ikhtilaf",
    icon: BookOpen,
  },
];

interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: Message[];
}

const SESSIONS_KEY = "alhikmah_chat_sessions";

function sessionTitle(msgs: Message[]): string {
  const first = msgs.find((m) => m.role === "user")?.content.trim() ?? "";
  if (!first) return "Percakapan Baru";
  return first.length > 42 ? first.slice(0, 42) + "…" : first;
}

function blankSession(): ChatSession {
  return {
    id: crypto.randomUUID(),
    title: "Percakapan Baru",
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

// Lazy state init — reads localStorage during initial render (client only).
// Avoids setState inside useEffect which violates the strict lint rule.
// Migrates legacy single-history format into the first session.
function loadSessions(): ChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = localStorage.getItem(SESSIONS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((session: ChatSession) => ({ ...session, messages: ensureMessageIds(session.messages) }));
      }
    }
    const legacy = localStorage.getItem("alhikmah_chat_messages");
    const legacyId = localStorage.getItem("alhikmah_session_id") || crypto.randomUUID();
    if (legacy) {
      const msgs = JSON.parse(legacy);
      if (Array.isArray(msgs) && msgs.length > 0) {
        return [{
          id: legacyId,
          title: sessionTitle(msgs),
          updatedAt: new Date().toISOString(),
          messages: ensureMessageIds(msgs),
        }];
      }
    }
  } catch {}
  return [blankSession()];
}

function persistSessions(next: ChatSession[]) {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(next));
  } catch {}
}

function statusClass(status: "checking" | "online" | "offline"): string {
  if (status === "online") {
    return "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-300/40 dark:border-emerald-800/40";
  }
  if (status === "offline") {
    return "bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-300 border-red-300/40 dark:border-red-800/40";
  }
  return "bg-yellow-100 dark:bg-yellow-950/80 text-yellow-700 dark:text-yellow-300 border-yellow-300/40 dark:border-yellow-800/40";
}

function statusText(status: "checking" | "online" | "offline", provider: string): string {
  if (status === "online") return provider ? `● ${provider}` : "Online";
  if (status === "offline") return "Offline";
  return "Checking...";
}

export default function ChatPage() {
  const { language } = useLanguage();
  const isEn = language === "en";
  const [sessions, setSessions] = useState<ChatSession[]>(loadSessions);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const activeId = pinnedId ?? sessions[0]?.id ?? "";
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [llmStatus, setLlmStatus] = useState<"checking" | "online" | "offline">("checking");
  const [dismissOfflineBanner, setDismissOfflineBanner] = useState(false);
  const webLLM = useWebLLM();
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [showSessions, setShowSessions] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Ref accumulates streamed tokens outside React render cycle — avoids
  // React compiler's "immutable captured variable" error on reassignment.
  const assistantContentRef = useRef("");
  const assistantSourcesRef = useRef<Reference[]>([]);

  const activeSession = sessions.find((s) => s.id === activeId) ?? sessions[0];
  const messages = useMemo(() => activeSession?.messages ?? [], [activeSession]);
  // Session id doubles as backend session id — history stays per conversation.
  const sessionId = activeSession?.id ?? "";

  // Single write path: updates active session messages + auto-title + persist.
  const updateMessages = (updater: (prev: Message[]) => Message[]) => {
    setSessions((prev) => {
      const next = prev.map((s) => {
        if (s.id !== activeId) return s;
        const msgs = updater(s.messages);
        return {
          ...s,
          messages: msgs,
          title: s.title === "Percakapan Baru" ? sessionTitle(msgs) : s.title,
          updatedAt: new Date().toISOString(),
        };
      });
      persistSessions(next);
      return next;
    });
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleScroll = useCallback(() => {
    if (chatContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
      setShowScrollTop(scrollTop > 200);
      setShowScrollBottom(scrollHeight - scrollTop - clientHeight > 200);
    }
  }, []);

  const scrollToTop = () => {
    chatContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const autoResizeTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  };

  const resetTextareaHeight = () => {
    const el = textareaRef.current;
    if (el) el.style.height = "auto";
  };

  // --- Chat Pro: provider picker ---
  interface LlmProvider {
    id: string;
    name: string;
    available: boolean;
  }
  const [providers, setProviders] = useState<LlmProvider[]>([]);
  const [activeProvider, setActiveProvider] = useState("");
  const [showProviders, setShowProviders] = useState(false);

  const loadProviders = () => {
    fetchWithTimeout(`${API_URL}/api/llm/providers`)
      .then((res) => res.json())
      .then((data) => {
        setProviders(data.providers ?? []);
        setActiveProvider(data.active ?? "");
      })
      .catch(() => {});
  };

  const switchProvider = async (id: string) => {
    if (id === activeProvider) {
      setShowProviders(false);
      return;
    }
    try {
      const res = await fetch(`${API_URL}/api/llm/provider`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Gagal ganti model");
      setActiveProvider(data.active);
      setShowProviders(false);
      setLlmStatus("online");
    } catch (err: unknown) {
      Swal.fire({
        icon: "error",
        title: "Gagal Ganti Model",
        text: err instanceof Error ? err.message : "Terjadi kesalahan",
        confirmButtonColor: "#059669",
      });
    }
  };

  // --- Chat Pro: voice input (Web Speech API) ---
  interface SpeechResult {
    isFinal: boolean;
    0: { transcript: string };
  }
  interface SpeechInstance {
    lang: string;
    interimResults: boolean;
    resultIndex: number;
    results: ArrayLike<SpeechResult>;
    onresult: ((ev: SpeechInstance) => void) | null;
    onend: (() => void) | null;
    onerror: (() => void) | null;
    start: () => void;
    stop: () => void;
  }
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioBars, setAudioBars] = useState<number[]>(() => Array(20).fill(18));
  const recognitionRef = useRef<SpeechInstance | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopAudioVisualizer = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (recordTimerRef.current !== null) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setAudioBars(Array(20).fill(18));
    setRecordSeconds(0);
    setInterimText("");
  }, []);

  useEffect(() => {
    return () => {
      stopAudioVisualizer();
    };
  }, [stopAudioVisualizer]);

  const startAudioVisualizer = async () => {
    setRecordSeconds(0);
    recordTimerRef.current = setInterval(() => {
      setRecordSeconds((prev) => prev + 1);
    }, 1000);

    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.75;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateBars = () => {
        analyser.getByteFrequencyData(dataArray);
        const bars: number[] = [];
        for (let i = 0; i < 20; i++) {
          const val = dataArray[i % dataArray.length] ?? 0;
          // Skala tinggi bar 16% - 100% agar tetap terlihat responsif
          bars.push(Math.max(16, Math.min(100, Math.round((val / 255) * 100) + 16)));
        }
        setAudioBars(bars);
        rafRef.current = requestAnimationFrame(updateBars);
      };

      rafRef.current = requestAnimationFrame(updateBars);
    } catch {
      // Fallback animasi halus jika izin getUserMedia tidak tersedia
      let tick = 0;
      const fallbackAnimate = () => {
        tick += 0.12;
        const bars = Array.from({ length: 20 }, (_, i) =>
          Math.round(35 + Math.sin(tick + i * 0.6) * 28 + Math.cos(tick * 1.4 + i) * 15)
        );
        setAudioBars(bars);
        rafRef.current = requestAnimationFrame(fallbackAnimate);
      };
      rafRef.current = requestAnimationFrame(fallbackAnimate);
    }
  };

  const formatRecordTime = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const toggleListening = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechInstance;
      webkitSpeechRecognition?: new () => SpeechInstance;
    };
    const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SR) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "info",
        title: "Browser tidak mendukung input suara",
        showConfirmButton: false,
        timer: 2000,
      });
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      stopAudioVisualizer();
      setListening(false);
      return;
    }
    const rec = new SR();
    rec.lang = isEn ? "en-US" : "id-ID";
    rec.interimResults = true;
    rec.onresult = (ev) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) finalChunk += ev.results[i][0].transcript;
        else interimChunk += ev.results[i][0].transcript;
      }
      setInterimText(interimChunk.trim());
      if (finalChunk.trim()) {
        setInput((prev) => (prev ? prev + " " : "") + finalChunk.trim());
        setInterimText("");
        setTimeout(() => autoResizeTextarea(), 0);
      }
    };
    rec.onend = () => {
      setListening(false);
      stopAudioVisualizer();
    };
    rec.onerror = () => {
      setListening(false);
      stopAudioVisualizer();
    };
    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
      void startAudioVisualizer();
    } catch {
      stopAudioVisualizer();
    }
  };

  // --- Chat Pro: feedback jawaban AI (tersimpan lokal) ---
  const [feedback, setFeedback] = useState<Record<string, "up" | "down">>(() => {
    if (typeof window === "undefined") return {};
    try {
      return JSON.parse(localStorage.getItem("alhikmah_feedback") || "{}");
    } catch {
      return {};
    }
  });

  const giveFeedback = (key: string, value: "up" | "down") => {
    setFeedback((prev) => {
      const next = { ...prev };
      if (next[key] === value) delete next[key];
      else next[key] = value;
      try {
        localStorage.setItem("alhikmah_feedback", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // --- Chat Pro: jawab ulang pesan terakhir ---
  const regenerate = () => {
    if (loading || messages.length === 0) return;
    const last = messages.at(-1);
    if (last?.role !== "assistant") return;
    const prevUser = [...messages].reverse().find((m) => m.role === "user");
    if (!prevUser) return;
    updateMessages((prev) => prev.slice(0, -1));
    handleSend(prevUser.content);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    fetchWithTimeout(`${API_URL}/api/health`)
      .then((res) => res.json())
      .then((data) => setLlmStatus(data.llm_configured ? "online" : "offline"))
      .catch(() => setLlmStatus("offline"));
    loadProviders();
  }, []);

  useEffect(() => {
    fetch(`${API_URL}/api/chat/sessions`)
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => setSessions(previous => {
        const known = new Set(previous.map(session => session.id));
        const remote = (data.sessions || []).filter((session: { id: string }) => !known.has(session.id)).map((session: { id: string; title: string; updated_at: string }) => ({ id: session.id, title: session.title, updatedAt: session.updated_at, messages: [] as Message[] }));
        if (!remote.length) return previous;
        const next = [...remote, ...previous].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        persistSessions(next); return next;
      }))
      .catch(() => {});
  }, []);

  const getCurrentTime = () => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const appendAssistantMessage = (content: string) => {
    updateMessages((prev) => {
      const updated = [...prev];
      const last = updated.at(-1);
      if (!last) return prev;
      updated.splice(-1, 1, { ...last, content });
      return updated;
    });
  };

  const handleStreamEvent = (event: ChatStreamEvent) => {
    if (event.type === "done") return;
    if (event.type === "sources") {
      const sources = event.sources.flatMap((source): Reference[] => {
        if (source.type === "quran" && typeof source.surah === "string" && typeof source.verse === "number") {
          const label = `QS. ${source.surah}${typeof source.surah_number === "number" ? ` [${source.surah_number}]` : ""}: ${source.verse}`;
          return [{ id: `quran:${source.surah_number}:${source.verse}`, type: "quran", label, detail: typeof source.excerpt === "string" ? source.excerpt : "Teks ayat terverifikasi dari tool.", href: `/quran?surah=${source.surah_number}&ayat=${source.verse}` }];
        }
        if (source.type === "hadith" && typeof source.kitab === "string" && typeof source.number === "number") {
          return [{ id: `hadith:${source.kitab}:${source.number}`, type: "hadith", label: `${source.kitab} No. ${source.number}`, detail: typeof source.excerpt === "string" ? source.excerpt : "Teks hadits terverifikasi dari tool.", href: `/hadith?kitab=${encodeURIComponent(source.kitab)}&nomor=${source.number}` }];
        }
        return [];
      });
      assistantSourcesRef.current = [...assistantSourcesRef.current, ...sources.filter(source => !assistantSourcesRef.current.some(item => item.id === source.id))];
      return;
    }
    if (event.type === "error") {
      assistantContentRef.current = `Maaf, ${event.message}`;
    } else {
      assistantContentRef.current += event.text;
    }
    appendAssistantMessage(assistantContentRef.current);
  };

  const handleStream = async (res: Response) => {
    assistantContentRef.current = "";
    assistantSourcesRef.current = [];
    const placeholder = makeMessage("assistant", "", getCurrentTime());
    updateMessages((prev) => [...prev, placeholder]);
    await readChatStream(res, handleStreamEvent);
    const references = assistantSourcesRef.current.length ? assistantSourcesRef.current : extractReferences(assistantContentRef.current);
    if (references.length) {
      updateMessages((prev) => {
        const updated = [...prev];
        const last = updated.at(-1);
        if (last?.role === "assistant") updated.splice(-1, 1, { ...last, references });
        return updated;
      });
    }
  };

  const handleRegularResponse = async (res: Response) => {
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 503) {
        throw new Error("LLM belum dikonfigurasi. Silakan atur API key GripHub/Gemini di backend atau jalankan Ollama.");
      }
      throw new Error(data.detail || "Gagal memproses pesan dari server.");
    }
    updateMessages((prev) => [
      ...prev,
      { ...makeMessage("assistant", data.response, getCurrentTime()), references: extractReferences(data.response) },
    ]);
  };

  const runOfflineGenerate = async (userMessage: string) => {
    assistantContentRef.current = "";
    const placeholder = makeMessage("assistant", "", getCurrentTime());
    updateMessages((prev) => [...prev, placeholder]);

    const history = messages
      .filter((m) => m.content.trim().length > 0)
      .slice(-8)
      .map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));
    history.push({ role: "user", content: userMessage });

    await webLLM.generate(
      history,
      (chunk) => {
        assistantContentRef.current += chunk;
        appendAssistantMessage(assistantContentRef.current);
      },
      () => {
        const references = extractReferences(assistantContentRef.current);
        if (references.length) {
          updateMessages((prev) => {
            const updated = [...prev];
            const last = updated.at(-1);
            if (last?.role === "assistant") updated.splice(-1, 1, { ...last, references });
            return updated;
          });
        }
      }
    );
  };

  const handleSend = async (textToSend?: string) => {
    const userMessage = (textToSend ?? input).trim();
    if (!userMessage || loading) return;

    if (!textToSend) {
      setInput("");
      resetTextareaHeight();
    }

    updateMessages((prev) => [
      ...prev,
      makeMessage("user", userMessage, getCurrentTime()),
    ]);
    setLoading(true);

    try {
      // Jika backend offline dan WebLLM sudah siap, langsung proses di browser
      if (llmStatus === "offline" && webLLM.isReady) {
        await runOfflineGenerate(userMessage);
        return;
      }

      const res = await fetch(`${API_URL}/api/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage, session_id: sessionId, language }),
      });

      const isStreaming = res.ok && res.headers.get("content-type")?.includes("text/event-stream");
      if (isStreaming) {
        await handleStream(res);
      } else {
        await handleRegularResponse(res);
      }
    } catch (err: unknown) {
      // Fallback otomatis ke WebLLM jika tersedia saat koneksi backend gagal
      if (webLLM.isReady) {
        setLlmStatus("offline");
        await runOfflineGenerate(userMessage);
        return;
      }

      setLlmStatus("offline");
      setDismissOfflineBanner(false);
      const errorMessage = err instanceof Error ? err.message : "Terjadi kesalahan koneksi";
      updateMessages((prev) => {
        const last = prev.at(-1);
        if (last?.role === "assistant" && !last.content) {
          return prev.slice(0, -1);
        }
        return prev;
      });
      Swal.fire({
        icon: "error",
        title: "Backend Tidak Terjangkau",
        text: `${errorMessage}. Kamu bisa mengaktifkan Mode Offline (WebLLM) di panel atas untuk chat langsung di browser.`,
        confirmButtonColor: "#059669",
        customClass: {
          popup: "rounded-2xl dark:bg-slate-900 dark:text-white border dark:border-slate-800"
        }
      });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const clearChat = () => {
    Swal.fire({
      title: "Hapus Riwayat Chat?",
      text: "Semua pesan dalam sesi percakapan ini akan dihapus.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Hapus Semua",
      cancelButtonText: "Batal",
      customClass: {
        popup: "rounded-2xl dark:bg-slate-900 dark:text-white border dark:border-slate-800"
      }
    }).then((result) => {
      if (result.isConfirmed) {
        // Reset sesi aktif dengan id backend baru + bersihkan format lama
        const newId = crypto.randomUUID();
        setSessions((prev) => {
          const next = prev.map((s) =>
            s.id === activeId
              ? { ...s, id: newId, title: "Percakapan Baru", messages: [], updatedAt: new Date().toISOString() }
              : s
          );
          persistSessions(next);
          return next;
        });
        setPinnedId(newId);
        try {
          localStorage.removeItem("alhikmah_chat_messages");
          localStorage.removeItem("alhikmah_session_id");
        } catch {}
      }
    });
  };

  const createSession = () => {
    const fresh = blankSession();
    setSessions((prev) => {
      const next = [fresh, ...prev];
      persistSessions(next);
      return next;
    });
    setPinnedId(fresh.id);
    resetTextareaHeight();
    setShowSessions(false);
  };

  const deleteSession = (id: string) => {
    const next = sessions.filter((s) => s.id !== id);
    const final = next.length > 0 ? next : [blankSession()];
    persistSessions(final);
    setSessions(final);
    if (id === activeId) setPinnedId(final[0]?.id ?? null);
  };

  const loadServerSession = async (id: string) => {
    try {
      const response = await fetch(`${API_URL}/api/chat/sessions/${id}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Riwayat tidak dapat dimuat.");
      const restored: Message[] = (data.messages || []).map((message: { role: "user" | "assistant"; content: string; created_at?: string }) => makeMessage(message.role, message.content, message.created_at ? new Date(message.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : undefined));
      setSessions(previous => {
        const next = previous.map(session => session.id === id ? { ...session, title: data.title, updatedAt: data.updated_at, messages: restored } : session);
        persistSessions(next); return next;
      });
    } catch { /* Local copy remains available when the server is offline. */ }
  };

  const sessionToMarkdown = (s: ChatSession): string => {
    const lines = [
      `# ${s.title}`,
      "",
      `_Diekspor dari Al-Hikmah AI • ${new Date(s.updatedAt).toLocaleString("id-ID")}_`,
      "",
    ];
    for (const m of s.messages) {
      const who = m.role === "user" ? "🧑 Anda" : "🤖 Al-Hikmah AI";
      const header = m.timestamp ? `## ${who} • ${m.timestamp}` : `## ${who}`;
      lines.push(header, "", m.content, "");
    }
    return lines.join("\n");
  };

  const exportSession = () => {
    if (!activeSession || messages.length === 0) return;
    const blob = new Blob([sessionToMarkdown(activeSession)], {
      type: "text/markdown;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const safe = activeSession.title.slice(0, 30).replace(/[^\w\- ]+/g, "").trim() || "chat";
    a.download = `al-hikmah-${safe}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const copyAllSession = async () => {
    if (!activeSession || messages.length === 0) return;
    try {
      await navigator.clipboard.writeText(sessionToMarkdown(activeSession));
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Seluruh percakapan disalin!",
        showConfirmButton: false,
        timer: 1500,
      });
    } catch {}
  };

  const shareSession = async () => {
    if (!activeSession || messages.length === 0) return;
    const confirm = await Swal.fire({ title: "Bagikan percakapan?", text: "Siapa pun yang memiliki tautan dapat membaca seluruh isi sesi ini. Pastikan tidak ada data pribadi.", icon: "warning", showCancelButton: true, confirmButtonText: "Buat tautan", cancelButtonText: "Batal", confirmButtonColor: "#059669" });
    if (!confirm.isConfirmed) return;
    try {
      const res = await fetch(`${API_URL}/api/chat/sessions/${sessionId}/share`, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.slug) throw new Error(data.detail || "Tautan belum dapat dibuat.");
      const url = `${window.location.origin}/shared/${data.slug}`;
      await navigator.clipboard.writeText(url);
      await Swal.fire({ icon: "success", title: "Tautan disalin", text: "Chat menjadi publik hanya melalui tautan ini.", confirmButtonColor: "#059669" });
    } catch (error) {
      Swal.fire({ icon: "error", title: "Gagal membagikan", text: error instanceof Error ? error.message : "Coba lagi nanti.", confirmButtonColor: "#059669" });
    }
  };
  const unshareSession = async () => {
    if (!activeSession) return;
    const confirm = await Swal.fire({ title: "Cabut publikasi?", text: "Tautan publik lama tidak akan dapat dibuka lagi.", icon: "warning", showCancelButton: true, confirmButtonText: "Cabut", cancelButtonText: "Batal", confirmButtonColor: "#dc2626" });
    if (!confirm.isConfirmed) return;
    try { const res = await fetch(`${API_URL}/api/chat/sessions/${sessionId}/share`, { method: "DELETE" }); if (!res.ok) throw new Error(); await Swal.fire({ icon: "success", title: "Publikasi dicabut", confirmButtonColor: "#059669" }); }
    catch { Swal.fire({ icon: "error", title: "Gagal mencabut publikasi", text: "Coba lagi saat backend tersedia.", confirmButtonColor: "#059669" }); }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] max-w-5xl mx-auto w-full px-2 sm:px-4">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 sm:pb-4 border-b border-slate-200/60 dark:border-slate-800/60 mb-3 sm:mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-linear-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 truncate">
              <span>{isEn ? "Islamic AI Chatbot" : "Chatbot AI Keislaman"}</span>
              <button
                onClick={() => {
                  if (llmStatus === "offline") setDismissOfflineBanner(false);
                  loadProviders();
                  setShowProviders((v) => !v);
                }}
                title={
                  webLLM.isReady
                    ? "Mode Offline (WebLLM) aktif di browser"
                    : activeProvider
                      ? `Model: ${activeProvider} — klik untuk ganti`
                      : "Klik untuk pilih model AI"
                }
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 cursor-pointer transition-all active:scale-95 ${
                  webLLM.isReady && llmStatus === "offline"
                    ? "bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border-amber-300/50 dark:border-amber-700/50"
                    : statusClass(llmStatus)
                }`}
              >
                {webLLM.isReady && llmStatus === "offline"
                  ? "● Offline AI (WebLLM)"
                  : statusText(llmStatus, activeProvider)}
              </button>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {isEn ? "Ask religious matters, Al-Qur'an, Hadith & Tafsir responsively" : "Tanyakan masalah agama, Al-Qur'an, Hadits & Tafsir secara responsif"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowSessions((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border transition-all active:scale-95 cursor-pointer ${
              showSessions
                ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20"
                : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
            }`}
            title="Riwayat percakapan"
          >
            <History className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEn ? `History (${sessions.length})` : `Riwayat (${sessions.length})`}</span>
          </button>
          <button
            onClick={createSession}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 rounded-xl border border-emerald-200 dark:border-emerald-900/50 transition-all active:scale-95 cursor-pointer"
            title="Mulai percakapan baru"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEn ? "New Chat" : "Chat Baru"}</span>
          </button>
          {messages.length > 0 && (
            <>
            <button
              onClick={shareSession}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/40 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 rounded-xl border border-sky-200 dark:border-sky-900/50 transition-all active:scale-95 cursor-pointer"
              title="Bagikan sesi ini secara publik"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isEn ? "Share" : "Bagikan"}</span>
            </button>
            <button onClick={unshareSession} className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-300" title={isEn ? "Revoke public link" : "Cabut tautan publik"}>{isEn ? "Revoke link" : "Cabut publikasi"}</button>
            </>
          )}
          {messages.length > 0 && (
            <button
              onClick={clearChat}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 rounded-xl border border-rose-200 dark:border-rose-900/50 transition-all active:scale-95 cursor-pointer"
              title="Hapus pesan di sesi ini"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isEn ? "Clear" : "Bersihkan"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sessions Panel */}
      {showSessions && (
        <div className="mb-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-lg p-3 space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="max-h-56 overflow-y-auto space-y-1.5">
            {sessions.map((s) => {
              const isActive = s.id === activeId;
              return (
                <div
                  key={s.id}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition-all ${
                    isActive
                      ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800"
                      : "bg-transparent border-transparent hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <button
                    onClick={() => {
                      setPinnedId(s.id);
                      setShowSessions(false);
                      void loadServerSession(s.id);
                    }}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <p className={`text-xs font-semibold truncate ${isActive ? "text-emerald-700 dark:text-emerald-300" : "text-slate-800 dark:text-slate-200"}`}>
                      {s.title}
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">
                      {s.messages.length} pesan • {new Date(s.updatedAt).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </button>
                  {sessions.length > 1 && (
                    <button
                      onClick={() => deleteSession(s.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                      title="Hapus sesi ini"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {messages.length > 0 && (
            <div className="flex gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
              <button
                onClick={copyAllSession}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> {isEn ? "Copy All" : "Salin Semua"}
              </button>
              <button
                onClick={exportSession}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> {isEn ? "Export .md" : "Unduh .md"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Provider Panel */}
      {showProviders && (
        <div className="mb-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-lg p-3 space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
            {isEn ? "AI Model" : "Model AI"}
          </p>
          {providers.length === 0 && (
            <p className="text-xs text-slate-500 px-1 py-1">Memuat daftar model…</p>
          )}
          {providers.map((p) => {
            const isActive = p.id === activeProvider;
            return (
              <button
                key={p.id}
                onClick={() => switchProvider(p.id)}
                disabled={!p.available || loading}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl border text-left text-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  isActive
                    ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800"
                    : "bg-transparent border-transparent hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${p.available ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"}`} />
                <span className={`font-semibold flex-1 ${isActive ? "text-emerald-700 dark:text-emerald-300" : "text-slate-700 dark:text-slate-300"}`}>
                  {p.name}
                </span>
                {isActive && <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                {!p.available && <span className="text-[10px] text-slate-400">butuh API key</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* Offline WebLLM Mode Panel */}
      {(webLLM.isReady || webLLM.isLoading || webLLM.isGenerating || (llmStatus === "offline" && !dismissOfflineBanner)) && (
        <div className="mb-3">
          <OfflineModePanel
            status={webLLM.status}
            loadProgress={webLLM.loadProgress}
            loadText={webLLM.loadText}
            loadedModel={webLLM.loadedModel}
            error={webLLM.error}
            onLoad={webLLM.loadModel}
            onUnload={webLLM.unload}
            onDismiss={() => setDismissOfflineBanner(true)}
          />
        </div>
      )}

      {/* Main Chat Box Container */}
      <div 
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto rounded-3xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/80 backdrop-blur-xl shadow-xl p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6 relative min-h-0"
      >
        
        {/* Empty State / Welcome Screen */}
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] py-6 sm:py-8 text-center max-w-2xl mx-auto space-y-4 sm:space-y-6 px-2">
            <div className="relative">
              <div className="w-16 sm:w-20 h-16 sm:h-20 rounded-3xl bg-linear-to-tr from-emerald-600 via-teal-500 to-emerald-400 flex items-center justify-center text-white text-3xl sm:text-4xl shadow-xl shadow-emerald-500/25">
                🕌
              </div>
              <div className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-emerald-500 text-white shadow-md">
                <Sparkles className="w-4 h-4 animate-spin-slow" />
              </div>
            </div>

            <div>
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </span>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-slate-100 mt-2 tracking-tight">
                Assalamu&apos;alaikum Wr. Wb.
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                {isEn ? (
                  <>Welcome to <span className="font-semibold text-emerald-600 dark:text-emerald-400">Al-Hikmah AI</span>. Inquire about Islamic rulings, Al-Qur&apos;an verses, authentic hadith, and worship guides.</>
                ) : (
                  <>Selamat datang di <span className="font-semibold text-emerald-600 dark:text-emerald-400">Al-Hikmah AI</span>. Ajukan pertanyaan seputar hukum Islam, ayat Al-Qur&apos;an, hadits sahih, maupun panduan ibadah.</>
                )}
              </p>
            </div>

            {/* Quick Prompt Cards Grid */}
            <div className="w-full pt-2 sm:pt-4">
              <p className="text-[10px] sm:text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 text-left">
                {isEn ? "💡 Popular Question Examples:" : "💡 Contoh Pertanyaan Populer:"}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                {SUGGESTED_PROMPTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.title}
                      onClick={() => handleSend(item.prompt)}
                      className="group p-3 sm:p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 hover:border-emerald-500/50 dark:hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/5 transition-all text-left flex items-start gap-3 cursor-pointer"
                    >
                      <div className="p-2 rounded-xl bg-emerald-50 dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] sm:text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate pr-2">
                            {item.title}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-1 transition-transform shrink-0" />
                        </div>
                        <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                          {item.prompt}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Message Bubbles */}
        {messages.map((msg, i) => (
          <div
            key={msg.id}
            className={`flex items-start gap-2 sm:gap-3 ${
              msg.role === "user" ? "flex-row-reverse" : "flex-row"
            } animate-in fade-in slide-in-from-bottom-2 duration-300`}
          >
            {/* Avatar */}
            <div
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-2xl flex items-center justify-center text-sm font-semibold shrink-0 shadow-md ${
                msg.role === "user"
                  ? "bg-linear-to-tr from-emerald-600 to-teal-600 text-white"
                  : "bg-slate-800 text-emerald-400 border border-emerald-500/30"
              }`}
            >
              {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            {/* Bubble Content — w-fit agar lebar mengikuti isi, max-w agar adaptif di layar kecil */}
            <div
              className={`w-fit max-w-[92%] sm:max-w-[85%] md:max-w-[78%] min-w-16 rounded-3xl p-3 sm:p-4 md:p-5 relative group ${
                msg.role === "user"
                  ? "bg-linear-to-r from-emerald-600 to-teal-600 text-white rounded-tr-xs shadow-lg shadow-emerald-600/15"
                  : "bg-white dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 rounded-tl-xs border border-slate-200/80 dark:border-slate-700/80 shadow-md"
              }`}
            >
              {/* Header inside Bubble */}
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-700/60 text-xs">
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  {msg.role === "assistant" ? (
                    <><Sparkles className="w-3.5 h-3.5" /> Al-Hikmah Assistant</>
                  ) : (
                    <><User className="w-3.5 h-3.5" /> {isEn ? "You" : "Anda"}</>
                  )}
                </span>
                <div className="flex items-center gap-0.5">
                  {msg.role === "assistant" && (
                    <>
                      <button
                        onClick={() => giveFeedback(`${sessionId}-${i}`, "up")}
                        className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                          feedback[`${sessionId}-${i}`] === "up"
                            ? "text-emerald-500"
                            : "text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400"
                        }`}
                        title="Jawaban membantu"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => giveFeedback(`${sessionId}-${i}`, "down")}
                        className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                          feedback[`${sessionId}-${i}`] === "down"
                            ? "text-rose-500"
                            : "text-slate-400 hover:text-rose-500"
                        }`}
                        title="Jawaban kurang tepat"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                      </button>
                      {i === messages.length - 1 && !loading && (
                        <button
                          onClick={regenerate}
                          className="p-1.5 rounded-md text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                          title="Jawab ulang"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  )}
                  <button
                    onClick={() => copyToClipboard(msg.content, msg.id)}
                    className="flex items-center gap-1 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors p-1 rounded-md cursor-pointer"
                    title="Salin Pesan"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-[10px] text-emerald-500">Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span className="text-[10px]">Salin</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Message content — Markdown for AI, plain for user */}
              {msg.role === "assistant" ? (
                <div className="prose prose-sm sm:prose-base dark:prose-invert max-w-none min-w-0 prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-ol:my-1 prose-li:my-0 overflow-wrap-anywhere wrap-break-word prose-pre:overflow-x-auto prose-pre:max-w-full prose-pre:text-xs sm:prose-pre:text-sm prose-table:block prose-table:overflow-x-auto prose-table:max-w-full prose-img:max-w-full prose-img:rounded-xl prose-code:wrap-break-word">
                  <Markdown remarkPlugins={[remarkGfm]}>
                    {msg.content}
                  </Markdown>
                </div>
              ) : (
                <div className="whitespace-pre-wrap wrap-break-word overflow-wrap-anywhere leading-relaxed text-sm md:text-base font-normal min-w-0">
                  {msg.content}
                </div>
              )}

              {msg.role === "assistant" && <ReferencePanel references={msg.references} />}

              {/* Timestamp */}
              {msg.timestamp && (
                <div
                  className={`text-[10px] mt-2 text-right ${
                    msg.role === "user"
                      ? "text-emerald-100/80"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {msg.timestamp}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Loading Indicator */}
        {loading && (
          <div className="flex items-start gap-2 sm:gap-3 animate-in fade-in duration-200">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-slate-800 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 px-4 sm:px-5 py-3 sm:py-4 rounded-3xl rounded-tl-xs shadow-md flex items-center gap-3">
              <div className="flex gap-1.5 items-center">
                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-bounce" />
                <span className="w-2.5 h-2.5 bg-teal-500 rounded-full animate-bounce [animation-delay:0.15s]" />
                <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:0.3s]" />
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 italic">
                Al-Hikmah AI sedang memproses jawaban & rujukan...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Scroll Top / Bottom Buttons */}
      {(showScrollTop || showScrollBottom) && (
        <div className="fixed bottom-20 sm:bottom-28 right-4 sm:right-6 z-50 flex flex-col gap-2">
          {showScrollTop && (
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Kembali ke atas"
              title="Kembali ke atas"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 flex items-center justify-center hover:bg-emerald-500 transition-all active:scale-95 cursor-pointer animate-in fade-in touch-manipulation"
            >
              <ArrowUp className="w-4 h-4 sm:w-4 sm:h-4" />
            </button>
          )}
          {showScrollBottom && (
            <button
              type="button"
              onClick={scrollToBottom}
              aria-label="Ke bawah percakapan"
              title="Ke bawah percakapan"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 flex items-center justify-center hover:bg-emerald-500 transition-all active:scale-95 cursor-pointer animate-in fade-in touch-manipulation"
            >
              <ArrowDown className="w-4 h-4 sm:w-4 sm:h-4" />
            </button>
          )}
        </div>
      )}

      {/* Input Form Bar */}
      <div className="mt-3 sm:mt-4 space-y-2">
        {listening && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-red-50/90 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-4 py-3 shadow-sm animate-in fade-in">
            <div className="flex items-center gap-3 min-w-0">
              <span className="relative flex h-3 w-3 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-red-700 dark:text-red-300">
                    {isEn ? "Listening..." : "Mendengarkan suara..."}
                  </span>
                  <span className="text-xs font-mono font-semibold text-red-600 dark:text-red-400">
                    {formatRecordTime(recordSeconds)}
                  </span>
                </div>
                {interimText && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 truncate italic mt-0.5">
                    &ldquo;{interimText}&rdquo;
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              {/* Grafik Gelombang Suara Real-time */}
              <div
                aria-hidden="true"
                className="flex items-center gap-1 h-8 px-2"
              >
                {audioBars.map((height, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${height}%` }}
                    className="w-1 rounded-full bg-linear-to-t from-red-500 to-emerald-500 transition-[height] duration-75"
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={toggleListening}
                className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors shrink-0 cursor-pointer"
              >
                {isEn ? "Stop" : "Selesai"}
              </button>
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative flex items-end gap-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-2 sm:p-2 shadow-xl focus-within:ring-2 focus-within:ring-emerald-500/50 focus-within:border-emerald-500 transition-all"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              autoResizeTextarea();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={isEn ? "Ask about Al-Qur'an, Hadith, Fiqh... (Enter to send, Shift+Enter for newline)" : "Tanyakan hal tentang Al-Qur'an, Hadits, Fiqih... (Enter kirim, Shift+Enter baris baru)"}
            disabled={loading}
            className="flex-1 px-3 sm:px-4 py-2.5 sm:py-3 bg-transparent border-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none text-sm sm:text-base disabled:opacity-50 min-w-0 resize-none overflow-y-auto max-h-40 leading-relaxed"
          />

          <button
            type="button"
            onClick={toggleListening}
            disabled={loading}
            title={listening ? "Berhenti merekam" : "Input suara"}
            className={`p-2.5 sm:p-3 rounded-xl transition-all active:scale-95 shrink-0 cursor-pointer disabled:opacity-40 ${
              listening
                ? "bg-red-500 text-white shadow-lg shadow-red-500/30 animate-pulse"
                : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400"
            }`}
          >
            <Mic className="w-4 h-4" />
          </button>

          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 sm:px-5 py-2.5 sm:py-3 bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium rounded-xl shadow-lg shadow-emerald-600/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95 flex items-center gap-2 text-sm shrink-0 cursor-pointer touch-manipulation"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span className="hidden sm:inline">Kirim</span>
                <Send className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-[10px] sm:text-[11px] text-center text-slate-400 dark:text-slate-500 mt-2">
          Tekan <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono text-[9px] sm:text-[10px]">Enter</kbd> untuk mengirim, <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono text-[9px] sm:text-[10px]">Shift+Enter</kbd> baris baru. AI dapat membuat kekeliruan, selalu tabayyun dengan ulama.
        </p>
      </div>
    </div>
  );
}
