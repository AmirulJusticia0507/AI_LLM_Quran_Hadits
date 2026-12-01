import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { manhajNuMuhammadiyah } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Manhaj Keilmuan NU & Muhammadiyah — Al-Hikmah AI',
  description:
    'Memahami metodologi beragama, Bahtsul Masail & amaliah Ahlussunnah Wal Jama\'ah NU serta manhaj Tajdid & Majelis Tarjih Muhammadiyah secara berimbang.',
};

export default function Page() {
  return <LearningCourse course={manhajNuMuhammadiyah} />;
}
