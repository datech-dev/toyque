"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#460329] px-4 py-2 rounded-lg hover:bg-[#32021d] transition-colors shadow-sm"
    >
      <Printer className="w-4 h-4" />
      <span>Print Label</span>
    </button>
  );
}

