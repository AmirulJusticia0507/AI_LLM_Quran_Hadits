import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { adabBertetangga } from '@/data/learning';

export const metadata: Metadata = {
  title: adabBertetangga.title,
  description: adabBertetangga.description,
};

export default function Page() {
  return <LearningCourse course={adabBertetangga} />;
}
