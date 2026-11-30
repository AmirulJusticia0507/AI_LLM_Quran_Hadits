import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Praktek Baca Iqro 1–6 Interaktif - Belajar Membaca Al-Qur'an",
  description:
    "Latihan praktek membaca Al-Qur'an bertahap dari Iqro 1 hingga Iqro 6 lengkap dengan audio pelafalan Arab, mode uji baca mikrofon, transliterasi, dan pelacakan progres.",
};

export default function IqroLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
