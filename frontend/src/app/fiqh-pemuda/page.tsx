import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhPemuda } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhPemuda.title,
  description: fiqhPemuda.description,
};

export default function Page() {
  return <LearningCourse course={fiqhPemuda} />;
}
