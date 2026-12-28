import type { Metadata } from 'next';
import { FileDown } from 'lucide-react';
import LearningCourse from '@/components/LearningCourse';
import { komparasi } from '@/data/learning';

export const metadata: Metadata = {
  title: komparasi.title,
  description: komparasi.description,
};

export default function Page() {
  return (
    <>
      <div className="max-w-4xl mx-auto px-4 pt-6">
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
              Dokumen PDF: Asal-Usul Nama Yeshua, Iēsous, Iesus, Jesus, hingga Yesus
            </p>
            <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
              Dilengkapi garis bawah berwarna (highlight) dan rujukan manuskrip abad ke-1 hingga era modern.
            </p>
          </div>
          <a
            href="/docs/asal-usul-nama-yesus-jesus.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shrink-0 transition-colors"
          >
            <FileDown className="w-4 h-4" />
            Buka / Unduh PDF
          </a>
        </div>
      </div>
      <LearningCourse course={komparasi} />
    </>
  );
}
