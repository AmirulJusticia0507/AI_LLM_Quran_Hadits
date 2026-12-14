import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { multazam } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Multazam: Keutamaan, Adab & Doa Mustajab — Al-Hikmah AI',
  description: 'Panduan lengkap mengenai Al-Multazam di Ka\'bah: letak antara Hajar Aswad dan Pintu Ka\'bah, adab berdoa setelah thawaf, keselamatan jamaah, dan doa pilihan.',
};

export default function Page() {
  return <LearningCourse course={multazam} />;
}
