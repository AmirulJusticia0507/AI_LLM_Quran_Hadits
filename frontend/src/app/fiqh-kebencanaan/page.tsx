import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhKebencanaan } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhKebencanaan.title,
  description: fiqhKebencanaan.description,
};

export default function Page() {
  return <LearningCourse course={fiqhKebencanaan} />;
}
