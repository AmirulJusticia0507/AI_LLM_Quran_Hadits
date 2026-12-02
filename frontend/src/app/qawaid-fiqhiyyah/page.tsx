import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { qawaidFiqhiyyah } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Qawaid Fiqhiyyah (Kaidah Pokok Fiqih) — Al-Hikmah AI',
  description:
    'Memahami 5 kaidah induk fiqih (Al-Qawaid al-Kubra) yang merangkum ratusan cabang hukum Islam dalam kehidupan sehari-hari.',
};

export default function Page() {
  return <LearningCourse course={qawaidFiqhiyyah} />;
}
