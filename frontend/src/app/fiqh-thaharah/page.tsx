import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhThaharah } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Fiqh Thaharah Mendalam (Bersuci & Najis) — Al-Hikmah AI',
  description:
    'Kajian rinci tentang pembagian air, klasifikasi najis dan cara menyucikannya, adab istinja\', wudhu, mandi wajib, hingga tayamum.',
};

export default function Page() {
  return <LearningCourse course={fiqhThaharah} />;
}
