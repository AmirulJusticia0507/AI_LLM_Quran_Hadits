import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { kitabAqidatulAwam } from '@/data/learning';

export const metadata: Metadata = {
  title: kitabAqidatulAwam.title,
  description: kitabAqidatulAwam.description,
};

export default function Page() {
  return <LearningCourse course={kitabAqidatulAwam} />;
}
