import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { bacaKitabKuning } from '@/data/learning';

export const metadata: Metadata = {
  title: bacaKitabKuning.title,
  description: bacaKitabKuning.description,
};

export default function Page() {
  return <LearningCourse course={bacaKitabKuning} />;
}
