import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { etikaJurnalistikRiset } from '@/data/learning';

export const metadata: Metadata = {
  title: etikaJurnalistikRiset.title,
  description: etikaJurnalistikRiset.description,
};

export default function Page() {
  return <LearningCourse course={etikaJurnalistikRiset} />;
}
