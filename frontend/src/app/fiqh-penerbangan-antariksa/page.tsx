import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhPenerbanganAntariksa } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhPenerbanganAntariksa.title,
  description: fiqhPenerbanganAntariksa.description,
};

export default function Page() {
  return <LearningCourse course={fiqhPenerbanganAntariksa} />;
}
