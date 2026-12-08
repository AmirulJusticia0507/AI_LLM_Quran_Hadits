import type { Metadata } from 'next';
import PenyusunKhutbah from '@/components/PenyusunKhutbah';

export const metadata: Metadata = {
  title: 'Penyusun Naskah Khutbah Jum\'at & Ied — Al-Hikmah AI',
  description:
    'Alat bantu interaktif penyusun naskah khutbah Jum\'at, Idul Fitri, dan Idul Adha lengkap dengan mukadimah Arab, dalil Al-Qur\'an & Hadits, mode baca mimbar, dan cetak PDF.',
};

export default function Page() {
  return <PenyusunKhutbah />;
}
