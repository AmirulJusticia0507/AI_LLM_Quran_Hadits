import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { kitabNashaihulIbad } from '@/data/learning';

export const metadata: Metadata = {
  title: kitabNashaihulIbad.title,
  description: kitabNashaihulIbad.description,
};

export default function Page() {
  return <LearningCourse course={kitabNashaihulIbad} />;
}
