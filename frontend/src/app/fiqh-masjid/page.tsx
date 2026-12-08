import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhMasjid } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhMasjid.title,
  description: fiqhMasjid.description,
};

export default function Page() {
  return <LearningCourse course={fiqhMasjid} />;
}
