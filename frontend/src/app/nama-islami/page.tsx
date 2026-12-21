import type { Metadata } from 'next';
import NamaIslami from '@/components/NamaIslami';

export const metadata: Metadata = {
  title: 'Nama Islami Anak (Putra & Putri) — Al-Hikmah AI',
  description:
    'Direktori dan perangkai nama Islami untuk anak laki-laki dan perempuan bersumber dari Al-Qur’an, Asmaul Husna, Nabi, Sahabat, dan Sahabiyah lengkap dengan tulisan Arab, arti, dan rujukan.',
};

export default function Page() {
  return <NamaIslami />;
}
