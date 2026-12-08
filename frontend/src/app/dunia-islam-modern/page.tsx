import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { duniaIslamModern } from '@/data/learning';

export const metadata: Metadata = {
  title: duniaIslamModern.title,
  description: duniaIslamModern.description,
};

export default function Page() {
  return <LearningCourse course={duniaIslamModern} />;
}
