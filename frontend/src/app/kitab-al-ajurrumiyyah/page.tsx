import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { kitabAlAjurrumiyyah } from '@/data/learning';

export const metadata: Metadata = {
  title: kitabAlAjurrumiyyah.title,
  description: kitabAlAjurrumiyyah.description,
};

export default function Page() {
  return <LearningCourse course={kitabAlAjurrumiyyah} />;
}
