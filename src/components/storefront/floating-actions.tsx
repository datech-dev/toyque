"use client";

import { useState, useEffect } from "react";
import { ArrowUp } from "lucide-react";
import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "@/components/shared/icons";

export function FloatingActions() {
  const pathname = usePathname();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 320);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isPdp = pathname.startsWith("/product/");
  const waText = isPdp
    ? `Hi Toyque! I have a question about this toy: https://toyque.in${pathname}`
    : "Hi Toyque! Need help choosing a toy for my child.";
  const waHref = `https://wa.me/917338877619?text=${encodeURIComponent(waText)}`;

  return (
    <>
      {/* Bottom-left: Sunny Yellow Scroll-to-Top FAB */}
      {showTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll to top"
          className="fixed bottom-5 left-5 z-40 w-11 h-11 rounded-full bg-[#ffc93c] hover:bg-[#f5b400] text-[#1e2251] shadow-lg flex items-center justify-center transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <ArrowUp className="w-5 h-5 stroke-[2.5]" />
        </button>
      )}

      {/* Bottom-right: WhatsApp Floating Pill */}
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Ask us on WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#25D366] hover:bg-[#1fa86a] text-white px-4 py-2.5 shadow-lg font-bold text-xs sm:text-sm transition-transform hover:-translate-y-0.5 fk-font-heading"
      >
        <WhatsAppIcon className="w-4 h-4 shrink-0" />
        <span>Ask us on WhatsApp</span>
      </a>
    </>
  );
}
