import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { lanjutanIqro6 } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Lanjutan Iqro 6 (Gharib, Musykilat & Tartil) — Al-Hikmah AI',
  description: 'Jembatan pasca-Iqro 6 menuju bacaan Al-Qur\'an tartil: bacaan gharib (saktah, imalah, isymam, tashil, naql), tanda shifir, waqaf-ibtida\', dan praktik Juz \'Amma.',
};

export default function Page() {
  return <LearningCourse course={lanjutanIqro6} />;
}
