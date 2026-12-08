import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { ulamaNusantara } from '@/data/learning';

export const metadata: Metadata = {
  title: ulamaNusantara.title,
  description: ulamaNusantara.description,
};

export default function Page() {
  return <LearningCourse course={ulamaNusantara} />;
}
