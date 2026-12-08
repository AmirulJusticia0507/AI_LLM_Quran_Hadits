import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhDisabilitas } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhDisabilitas.title,
  description: fiqhDisabilitas.description,
};

export default function Page() {
  return <LearningCourse course={fiqhDisabilitas} />;
}
