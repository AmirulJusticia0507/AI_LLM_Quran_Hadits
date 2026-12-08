import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { kitabSafinatunNaja } from '@/data/learning';

export const metadata: Metadata = {
  title: kitabSafinatunNaja.title,
  description: kitabSafinatunNaja.description,
};

export default function Page() {
  return <LearningCourse course={kitabSafinatunNaja} />;
}
