import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhUtangPiutang } from '@/data/learning';

export const metadata: Metadata = {
  title: fiqhUtangPiutang.title,
  description: fiqhUtangPiutang.description,
};

export default function Page() {
  return <LearningCourse course={fiqhUtangPiutang} />;
}
