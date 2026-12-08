import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { kesehatanOlahragaIslam } from '@/data/learning';

export const metadata: Metadata = {
  title: kesehatanOlahragaIslam.title,
  description: kesehatanOlahragaIslam.description,
};

export default function Page() {
  return <LearningCourse course={kesehatanOlahragaIslam} />;
}
