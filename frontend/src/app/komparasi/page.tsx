import type { Metadata } from 'next';
import KomparasiTimeline from '@/components/KomparasiTimeline';
import LearningCourse from '@/components/LearningCourse';
import { komparasi } from '@/data/learning';

export const metadata: Metadata = {
  title: komparasi.title,
  description: komparasi.description,
};

export default function Page() {
  return (
    <>
      <KomparasiTimeline />
      <LearningCourse course={komparasi} />
    </>
  );
}
