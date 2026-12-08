import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { khutbahIed } from '@/data/learning';

export const metadata: Metadata = {
  title: khutbahIed.title,
  description: khutbahIed.description,
};

export default function Page() {
  return <LearningCourse course={khutbahIed} />;
}
