import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { kitabTalimulMutaallim } from '@/data/learning';

export const metadata: Metadata = {
  title: kitabTalimulMutaallim.title,
  description: kitabTalimulMutaallim.description,
};

export default function Page() {
  return <LearningCourse course={kitabTalimulMutaallim} />;
}
