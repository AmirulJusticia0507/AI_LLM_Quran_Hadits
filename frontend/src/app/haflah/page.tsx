import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { haflah } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Haflah Akhirussanah & Khotmil Qur\'an — Al-Hikmah AI',
  description: 'Panduan lengkap menyelenggarakan dan memaknai Haflah Akhirussanah & Khotmil Qur\'an: susunan acara, tata cara bacaan khataman Juz \'Amma, doa khatam, dan adab.',
};

export default function Page() {
  return <LearningCourse course={haflah} />;
}
