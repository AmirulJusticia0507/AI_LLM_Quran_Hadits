import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { generasiTabiin } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Biografi Generasi Tabi\'in & Ulama Salaf — Al-Hikmah AI',
  description:
    'Meneladani generasi terbaik setelah sahabat Nabi ﷺ: Umar bin Abdul Aziz, Hasan al-Bashri, Sa\'id bin al-Musayyib, Uwais al-Qarni, dan Sufyan ats-Tsauri.',
};

export default function Page() {
  return <LearningCourse course={generasiTabiin} />;
}
