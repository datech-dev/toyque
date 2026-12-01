"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";

interface AnnouncementBarProps {
  text?: string;
  link?: string;
  enabled?: boolean;
}

export function AnnouncementBar({
  text = "Handcrafted Luxury • Free Delivery on Orders Above ₹499 Across India",
  link = "/shop",
  enabled = true,
}: AnnouncementBarProps) {
  if (!enabled) return null;

  return (
    <aside
      aria-label="Announcement"
      className="bg-[#FAF4EB] text-[#202321] py-2 px-4 text-center border-b border-[#EAE4DC] text-xs tracking-wider transition-all"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 flex-wrap">
        <Sparkles className="w-3.5 h-3.5 text-[#C6A66B] animate-pulse" />
        <Link
          href={link}
          className="hover:text-[#B38B45] transition-colors font-medium flex items-center gap-2"
        >
          <span>{text}</span>
          <span className="text-[10px] font-semibold tracking-widest uppercase text-[#B38B45] underline underline-offset-2">
            EXPLORE CATALOGUE →
          </span>
        </Link>
      </div>
    </aside>
  );
}
