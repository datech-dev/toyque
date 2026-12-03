"use client";

import { useEffect } from "react";
import { signOut } from "next-auth/react";
import { Loader2 } from "lucide-react";

export function ForceSignOut() {
  useEffect(() => {
    signOut({ callbackUrl: "/login" });
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF8F4] text-[#202321] gap-3 p-6">
      <Loader2 className="w-6 h-6 animate-spin text-[#B38B45]" />
      <p className="text-xs font-medium text-slate-600">
        Your session expired or was signed out. Redirecting to login...
      </p>
    </div>
  );
}
