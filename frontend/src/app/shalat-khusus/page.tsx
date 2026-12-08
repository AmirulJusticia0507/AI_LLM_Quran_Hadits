import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { shalatKhusus } from '@/data/learning';

export const metadata: Metadata = {
  title: shalatKhusus.title,
  description: shalatKhusus.description,
};

export default function Page() {
  return <LearningCourse course={shalatKhusus} />;
}
