import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { riyadhusShalihin } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Intisari Riyadhus Shalihin (Adab & Keutamaan Amal) — Al-Hikmah AI',
  description:
    'Kajian bab-bab utama kitab Riyadhus Shalihin karya Imam an-Nawawi: ikhlas, sabar, jujur, muraqabah, tobat, dan adab keseharian Muslim.',
};

export default function Page() {
  return <LearningCourse course={riyadhusShalihin} />;
}
