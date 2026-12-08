import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhKelautanNelayan } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhKelautanNelayan.title,
  description: fiqhKelautanNelayan.description,
};

export default function Page() {
  return <LearningCourse course={fiqhKelautanNelayan} />;
}
