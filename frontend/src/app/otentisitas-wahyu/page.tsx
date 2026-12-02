import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { otentisitasWahyu } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Penjagaan Keotentikan Al-Qur\'an & Hadits — Al-Hikmah AI',
  description:
    'Sejarah penulisan wahyu, pengumpulan mushaf Abu Bakar–Utsman RA, sistem sanad hadits, serta bukti ilmiah keaslian teks Al-Qur\'an sepanjang masa.',
};

export default function Page() {
  return <LearningCourse course={otentisitasWahyu} />;
}
