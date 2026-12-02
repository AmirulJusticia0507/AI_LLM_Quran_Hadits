import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { shalatSunnah } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Fiqh Shalat Sunnah & Amalan Harian — Al-Hikmah AI',
  description:
    'Panduan lengkap niat, waktu, jumlah rakaat, serta keutamaan shalat Rawatib, Dhuha, Tahajjud, Witir, Istikharah, Taubat, dan dzikir harian.',
};

export default function Page() {
  return <LearningCourse course={shalatSunnah} />;
}
