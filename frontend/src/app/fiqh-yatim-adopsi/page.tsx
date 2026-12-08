import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhYatimAdopsi } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhYatimAdopsi.title,
  description: fiqhYatimAdopsi.description,
};

export default function Page() {
  return <LearningCourse course={fiqhYatimAdopsi} />;
}
