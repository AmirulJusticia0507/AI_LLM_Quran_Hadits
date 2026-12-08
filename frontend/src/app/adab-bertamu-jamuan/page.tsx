import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { adabBertamuJamuan } from '@/data/learning';

export const metadata: Metadata = {
  title: adabBertamuJamuan.title,
  description: adabBertamuJamuan.description,
};

export default function Page() {
  return <LearningCourse course={adabBertamuJamuan} />;
}
