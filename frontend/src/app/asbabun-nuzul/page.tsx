import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { asbabunNuzul } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Asbabun Nuzul & Ayat-Ayat Hukum Pilihan — Al-Hikmah AI',
  description:
    'Memahami latar belakang sejarah turunnya ayat Al-Qur\'an (Asbabun Nuzul) dan konteks pemahaman Ayat-Ayat Hukum (Ayatul Ahkam) secara tepat.',
};

export default function Page() {
  return <LearningCourse course={asbabunNuzul} />;
}
