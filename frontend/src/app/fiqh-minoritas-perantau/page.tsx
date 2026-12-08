import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhMinoritasPerantau } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhMinoritasPerantau.title,
  description: fiqhMinoritasPerantau.description,
};

export default function Page() {
  return <LearningCourse course={fiqhMinoritasPerantau} />;
}
