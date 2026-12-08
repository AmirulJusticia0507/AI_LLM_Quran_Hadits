import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { perbandinganMazhabPraktis } from '@/data/learning';

export const metadata: Metadata = {
  title: perbandinganMazhabPraktis.title,
  description: perbandinganMazhabPraktis.description,
};

export default function Page() {
  return <LearningCourse course={perbandinganMazhabPraktis} />;
}
