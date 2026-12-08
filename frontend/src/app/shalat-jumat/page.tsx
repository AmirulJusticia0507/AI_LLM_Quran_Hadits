import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { shalatJumat } from '@/data/learning';

export const metadata: Metadata = {
  title: shalatJumat.title,
  description: shalatJumat.description,
};

export default function Page() {
  return <LearningCourse course={shalatJumat} />;
}
