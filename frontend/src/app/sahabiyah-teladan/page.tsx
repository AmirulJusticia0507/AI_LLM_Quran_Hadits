import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { sahabiyahTeladan } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Biografi Sahabiyah Teladan & Ummahatul Mukminin — Al-Hikmah AI',
  description:
    'Meneladani keteguhan iman, kecerdasan ilmu, dan keberanian para sahabiyah agung: Khadijah RA, Aisyah RA, Fatimah RA, Asma\' binti Abu Bakar, dan Nusaybah RA.',
};

export default function Page() {
  return <LearningCourse course={sahabiyahTeladan} />;
}
