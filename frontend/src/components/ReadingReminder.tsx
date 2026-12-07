"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

const STORAGE_KEY = "alhikmah-reading-reminder-v1";

type ReminderSettings = { enabled: boolean; time: string };

export default function ReadingReminder() {
  const { language } = useLanguage();
  const isEn = language === "en";
  const [settings, setSettings] = useState<ReminderSettings>({ enabled: false, time: "20:00" });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<ReminderSettings>;
          if (typeof parsed.enabled === "boolean" && typeof parsed.time === "string" && /^\d{2}:\d{2}$/.test(parsed.time)) {
            setSettings({ enabled: parsed.enabled, time: parsed.time });
          }
        }
      } catch {
        // Ignore invalid or unavailable browser storage.
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready || !settings.enabled || typeof window === "undefined" || !("serviceWorker" in navigator) || !("Notification" in window)) return;

    let timer: number | undefined;
    let cancelled = false;
    const scheduleNext = () => {
      const [hours, minutes] = settings.time.split(":").map(Number);
      const now = new Date();
      const next = new Date(now);
      next.setHours(hours, minutes, 0, 0);
      if (next <= now) next.setDate(next.getDate() + 1);
      timer = window.setTimeout(async () => {
        if (cancelled) return;
        try {
          const registration = await navigator.serviceWorker.ready;
          await registration.showNotification(isEn ? "A moment to read" : "Waktunya membaca", {
            body: isEn ? "Continue your Qur'an and hadith reading in Al-Hikmah AI." : "Lanjutkan membaca Al-Qur'an dan hadits di Al-Hikmah AI.",
            icon: "/icon-192.png",
            badge: "/icon-192.png",
            tag: "alhikmah-daily-reading",
            data: { url: "/quran" },
          });
        } catch {
          // Notification delivery is best effort; settings remain available to the user.
        }
        if (!cancelled) scheduleNext();
      }, Math.max(0, next.getTime() - now.getTime()));
    };
    scheduleNext();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [isEn, ready, settings.enabled, settings.time]);

  const saveSettings = (next: ReminderSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // The in-memory reminder can still run for this page session.
    }
  };

  const enableReminder = async () => {
    if (!("Notification" in window) || !("serviceWorker" in navigator)) return;
    let permission = Notification.permission;
    if (permission === "default") permission = await Notification.requestPermission();
    if (permission !== "granted") return;
    try {
      await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      saveSettings({ ...settings, enabled: true });
    } catch {
      // Don't claim an enabled reminder if the service worker could not register.
    }
  };

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm dark:border-emerald-900 dark:bg-emerald-950/25">
      <div className="flex min-w-0 items-start gap-3">
        {settings.enabled ? <Bell className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300" /> : <BellOff className="mt-0.5 size-4 shrink-0 text-slate-500" />}
        <div>
          <p className="font-semibold text-slate-800 dark:text-slate-100">{isEn ? "Daily reading reminder" : "Pengingat baca harian"}</p>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            {isEn ? "Only fires while this page is open; background push is not configured." : "Berbunyi selama halaman ini terbuka; push saat aplikasi ditutup belum tersedia."}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="reading-reminder-time">{isEn ? "Reminder time" : "Jam pengingat"}</label>
        <input
          id="reading-reminder-time"
          type="time"
          value={settings.time}
          onChange={(event) => saveSettings({ ...settings, time: event.target.value })}
          className="rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-slate-800 dark:border-emerald-800 dark:bg-slate-900 dark:text-slate-100"
          aria-label={isEn ? "Reminder time" : "Jam pengingat"}
        />
        {settings.enabled ? (
          <button type="button" onClick={() => saveSettings({ ...settings, enabled: false })} className="rounded-lg bg-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
            {isEn ? "Turn off" : "Matikan"}
          </button>
        ) : (
          <button type="button" disabled={!ready} onClick={enableReminder} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">
            {isEn ? "Enable" : "Aktifkan"}
          </button>
        )}
      </div>
    </section>
  );
}
