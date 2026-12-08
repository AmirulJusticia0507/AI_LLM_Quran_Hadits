import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { ruqyahSyariyyah } from '@/data/learning';

export const metadata: Metadata = {
  title: ruqyahSyariyyah.title,
  description: ruqyahSyariyyah.description,
};

export default function Page() {
  return <LearningCourse course={ruqyahSyariyyah} />;
}
