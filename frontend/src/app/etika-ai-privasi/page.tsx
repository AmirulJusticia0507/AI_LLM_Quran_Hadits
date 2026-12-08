import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { etikaAiPrivasi } from '@/data/learning';

export const metadata: Metadata = {
  title: etikaAiPrivasi.title,
  description: etikaAiPrivasi.description,
};

export default function Page() {
  return <LearningCourse course={etikaAiPrivasi} />;
}
