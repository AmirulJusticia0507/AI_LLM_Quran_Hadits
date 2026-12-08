import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhPakaianPerhiasan } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhPakaianPerhiasan.title,
  description: fiqhPakaianPerhiasan.description,
};

export default function Page() {
  return <LearningCourse course={fiqhPakaianPerhiasan} />;
}
