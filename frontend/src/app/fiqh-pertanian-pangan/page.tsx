import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhPertanianPangan } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhPertanianPangan.title,
  description: fiqhPertanianPangan.description,
};

export default function Page() {
  return <LearningCourse course={fiqhPertanianPangan} />;
}
