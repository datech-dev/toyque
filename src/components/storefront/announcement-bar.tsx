"use client";

import Link from "next/link";

interface AnnouncementBarProps {
  text?: string;
  link?: string;
  enabled?: boolean;
}

export function AnnouncementBar({
  text = "Free shipping above ₹999  |  Dispatched in 1–2 days  |  Safe, non-toxic wooden & sensory toys",
  link = "/shop",
  enabled = true,
}: AnnouncementBarProps) {
  if (!enabled) return null;

  const items = [
    text,
    "Gifts under ₹999 available",
    "Pan-India Tracked Delivery",
    "Hand-inspected quality for curious minds",
  ];

  return (
    <aside
      aria-label="Announcement"
      className="bg-[#1e2251] text-white py-2.5 overflow-hidden border-b border-[#15183b]"
    >
      <Link href={link} className="block focus:outline-none">
        <div className="fk-marquee-track">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              aria-hidden={dup === 1}
              className="flex items-center shrink-0 gap-10 pr-10 text-sm sm:text-[15px] font-extrabold tracking-wide whitespace-nowrap fk-font-heading"
            >
              {items.map((item, idx) => (
                <span key={`${dup}-${idx}`} className="inline-flex items-center gap-10">
                  <span>{item}</span>
                  <span className="text-[#ffc93c]" aria-hidden="true">
                    •
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </Link>
    </aside>
  );
}
