import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhKosmetikObat } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhKosmetikObat.title,
  description: fiqhKosmetikObat.description,
};

export default function Page() {
  return <LearningCourse course={fiqhKosmetikObat} />;
}
