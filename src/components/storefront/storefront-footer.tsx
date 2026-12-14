"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "@/components/shared/icons";

const MINIMAL_FOOTER_PREFIXES = ["/checkout", "/order-invoice", "/order-confirmation"];

export function StorefrontFooter() {
  const pathname = usePathname();
  const isMinimalFooter = MINIMAL_FOOTER_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (isMinimalFooter) {
    return (
      <footer className="bg-[#1e2251] text-white/80 py-4 px-4 text-center text-xs">
        <span>&copy; {new Date().getFullYear()} Toyque &middot; </span>
        <Link href="/privacy-policy" className="underline hover:text-[#ffc93c]">
          Privacy
        </Link>
        <span> &middot; </span>
        <Link href="/returns-refunds" className="underline hover:text-[#ffc93c]">
          Returns
        </Link>
        <span> &middot; </span>
        <a
          href="https://wa.me/918220431210"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-[#ffc93c]"
        >
          WhatsApp Support
        </a>
      </footer>
    );
  }

  return (
    <footer className="bg-[#1e2251] text-white pt-12 pb-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1320px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/15">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <Link
              href="/"
              className="inline-flex items-center bg-white rounded-[12px] px-3.5 py-2 shadow-xs"
            >
              <div className="relative w-44 h-12">
                <Image
                  src="/images/toyque-logo.png"
                  alt="Toyque logo"
                  fill
                  sizes="176px"
                  className="object-contain object-left"
                  unoptimized
                />
              </div>
            </Link>
            <p className="text-sm text-white/80 leading-relaxed max-w-sm">
              Safe, joyful wooden toys, sensory puzzles, and playful gifts crafted for curious little minds across India.
            </p>
            <div className="text-xs text-white/75 space-y-1">
              <p>
                Email:{" "}
                <a
                  href="mailto:toyque.store@gmail.com"
                  className="text-white underline hover:text-[#ffc93c]"
                >
                  toyque.store@gmail.com
                </a>
              </p>
              <p>
                Phone / WhatsApp:{" "}
                <a
                  href="https://wa.me/918220431210"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white underline hover:text-[#ffc93c]"
                >
                  +91 82204 31210
                </a>
              </p>
            </div>
          </div>

          {/* Link Column 1 */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-[#ffc93c] fk-font-heading">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm text-white/85">
              <li>
                <Link href="/" className="hover:text-[#ffc93c] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-[#ffc93c] transition-colors">
                  All Toys
                </Link>
              </li>
              <li>
                <Link href="/shop?maxPrice=999" className="hover:text-[#ffc93c] transition-colors">
                  Gifts under ₹999
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#ffc93c] transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#ffc93c] transition-colors">
                  About us
                </Link>
              </li>
            </ul>
          </div>

          {/* Link Column 2 */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-[#ffc93c] fk-font-heading">
              Policies &amp; Support
            </h4>
            <ul className="space-y-2.5 text-sm text-white/85">
              <li>
                <Link href="/track-order" className="hover:text-[#ffc93c] transition-colors">
                  Track Order
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#ffc93c] transition-colors">
                  Terms &amp; conditions
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-[#ffc93c] transition-colors">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link href="/shipping-policy" className="hover:text-[#ffc93c] transition-colors">
                  Shipping policy
                </Link>
              </li>
              <li>
                <Link href="/returns-refunds" className="hover:text-[#ffc93c] transition-colors">
                  Payments and returns
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/70">
          <p>&copy; {new Date().getFullYear()}, Toyque. Free delivery over ₹999.</p>

          <div className="flex items-center gap-3">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Toyque on Instagram"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#ffc93c] hover:text-[#1e2251] flex items-center justify-center transition-colors"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
            <a
              href="https://wa.me/918220431210"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Toyque on WhatsApp"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-[#ffc93c] hover:text-[#1e2251] flex items-center justify-center transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
