import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { haditsArbain } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Syarah Hadits Arba\'in Nawawi — Al-Hikmah AI',
  description:
    'Kajian tematik 42 hadits pokok ajaran Islam karya Imam an-Nawawi: niat, rukun Islam & Iman, halal-haram, ukhuwah, dan akhlak mulia.',
};

export default function Page() {
  return <LearningCourse course={haditsArbain} />;
}
