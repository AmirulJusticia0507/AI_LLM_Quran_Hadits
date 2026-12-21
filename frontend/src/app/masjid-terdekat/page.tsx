import type { Metadata } from 'next';
import MasjidTerdekat from '@/components/MasjidTerdekat';

export const metadata: Metadata = {
  title: 'Masjid & Musholla Terdekat — Al-Hikmah AI',
  description:
    'Temukan lokasi masjid dan musholla terdekat dari GPS atau nama kota lengkap dengan jarak, arah mata angin, pratinjau peta, dan rute navigasi.',
};

export default function Page() {
  return <MasjidTerdekat />;
}
