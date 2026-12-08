import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { ibadahLansia } from '@/data/learning';

export const metadata: Metadata = {
  title: ibadahLansia.title,
  description: ibadahLansia.description,
};

export default function Page() {
  return <LearningCourse course={ibadahLansia} />;
}
