import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { kitabMatanTaqrib } from '@/data/learning';

export const metadata: Metadata = {
  title: kitabMatanTaqrib.title,
  description: kitabMatanTaqrib.description,
};

export default function Page() {
  return <LearningCourse course={kitabMatanTaqrib} />;
}
