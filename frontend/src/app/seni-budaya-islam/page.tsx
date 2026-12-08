import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { seniBudayaIslam } from '@/data/learning';

export const metadata: Metadata = {
  title: seniBudayaIslam.title,
  description: seniBudayaIslam.description,
};

export default function Page() {
  return <LearningCourse course={seniBudayaIslam} />;
}
