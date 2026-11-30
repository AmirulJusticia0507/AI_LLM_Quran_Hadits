"use client";

import { useEffect, useState } from "react";
import { ArrowUp, ArrowDown } from "lucide-react";

export default function ScrollToTop() {
  const [showUp, setShowUp] = useState(false);
  const [showDown, setShowDown] = useState(false);

  useEffect(() => {
    const updateScrollButtons = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      setShowUp(scrollY > 300);
      setShowDown(docHeight - scrollY - winHeight > 300);
    };

    updateScrollButtons();
    window.addEventListener("scroll", updateScrollButtons, { passive: true });
    window.addEventListener("resize", updateScrollButtons, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScrollButtons);
      window.removeEventListener("resize", updateScrollButtons);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToBottom = () => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
  };

  if (!showUp && !showDown) return null;

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-2">
      {showUp && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Kembali ke atas"
          title="Kembali ke atas"
          className="flex items-center justify-center w-11 h-11 rounded-full bg-linear-to-br from-emerald-600 to-teal-700 text-white shadow-lg shadow-emerald-600/30 hover:from-emerald-500 hover:to-teal-600 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer border border-white/20"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
      {showDown && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="Ke bawah halaman"
          title="Ke bawah halaman"
          className="flex items-center justify-center w-11 h-11 rounded-full bg-linear-to-br from-emerald-600 to-teal-700 text-white shadow-lg shadow-emerald-600/30 hover:from-emerald-500 hover:to-teal-600 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer border border-white/20"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
