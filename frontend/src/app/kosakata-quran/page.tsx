import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { kosakataQuran } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Kosakata Kunci & Istilah Penting Al-Qur\'an — Al-Hikmah AI',
  description:
    'Memahami makna presisi kata-kata kunci Al-Qur\'an seperti Taqwa, Ihsan, Fitnah, Sabr, Zulm, Amanah, dan Syukur agar tidak salah tafsir.',
};

export default function Page() {
  return <LearningCourse course={kosakataQuran} />;
}
