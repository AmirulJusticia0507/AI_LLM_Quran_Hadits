import type { Metadata } from 'next';
import LearningCourse from '@/components/LearningCourse';
import { fiqhDigital } from '@/data/learning';

export const metadata: Metadata = {
  title: 'Fiqh Teknologi, AI & Transaksi Digital — Al-Hikmah AI',
  description:
    'Kajian hukum Islam kontemporer seputar etika penggunaan AI, e-commerce, dropship, paylater, serta aset kripto dan saham syariah.',
};

export default function Page() {
  return <LearningCourse course={fiqhDigital} />;
}
