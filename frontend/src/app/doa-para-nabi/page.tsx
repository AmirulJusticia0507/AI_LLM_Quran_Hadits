import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { doaParaNabi } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Tadabbur Doa-Doa Para Nabi dalam Al-Qur\'an — Al-Hikmah AI',
  description:
    'Menggali makna, konteks ujian, serta kekuatan munajat para Nabi—dari Nabi Adam, Ibrahim, Musa, Yunus, Ayyub, hingga Zakariya AS.',
};

export default function Page() {
  return <LearningCourse course={doaParaNabi} />;
}
