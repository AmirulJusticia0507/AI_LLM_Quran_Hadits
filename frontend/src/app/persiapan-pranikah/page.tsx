import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { persiapanPranikah } from '@/data/learning';

export const metadata: Metadata = {
  title: persiapanPranikah.title,
  description: persiapanPranikah.description,
};

export default function Page() {
  return <LearningCourse course={persiapanPranikah} />;
}
