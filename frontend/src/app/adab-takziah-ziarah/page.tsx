import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { adabTakziahZiarah } from '@/data/learning';

export const metadata: Metadata = {
  title: adabTakziahZiarah.title,
  description: adabTakziahZiarah.description,
};

export default function Page() {
  return <LearningCourse course={adabTakziahZiarah} />;
}
