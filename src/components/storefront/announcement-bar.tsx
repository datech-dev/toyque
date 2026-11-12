"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";

interface AnnouncementBarProps {
  text?: string;
  link?: string;
  enabled?: boolean;
}

export function AnnouncementBar({
  text = "Discover the latest collection | Explore Aazhi",
  link = "/shop",
  enabled = true,
}: AnnouncementBarProps) {
  if (!enabled) return null;

  return (
    <aside
      aria-label="Announcement"
      className="bg-[#E9DFD1] text-[#352A24] py-2 px-4 text-center border-b border-[#927B6B]/20 text-xs tracking-wider transition-all"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
        <Sparkles className="w-3 h-3 text-[#713D45] animate-pulse" />
        <Link
          href={link}
          className="hover:text-[#713D45] transition-colors font-medium flex items-center gap-1.5"
        >
          <span>{text}</span>
          <span className="text-[10px] underline underline-offset-2 ml-1">SHOP NOW →</span>
        </Link>
      </div>
    </aside>
  );
}

