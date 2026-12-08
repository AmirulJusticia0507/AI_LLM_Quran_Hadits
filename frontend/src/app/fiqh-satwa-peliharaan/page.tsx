import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhSatwaPeliharaan } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhSatwaPeliharaan.title,
  description: fiqhSatwaPeliharaan.description,
};

export default function Page() {
  return <LearningCourse course={fiqhSatwaPeliharaan} />;
}
