import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhTalakIddah } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Fiqh Talak, Rujuk, Khulu\' & Masa Iddah — Al-Hikmah AI',
  description:
    'Kajian hukum keluarga Islam saat rumah tangga berada di ujung perpisahan: tahapan ishlah, jenis talak, rujuk, khulu\', iddah, dan hak anak.',
};

export default function Page() {
  return <LearningCourse course={fiqhTalakIddah} />;
}
