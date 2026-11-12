import Link from "next/link";
import { Phone, Mail, MapPin } from "lucide-react";
import { InstagramIcon } from "@/components/shared/icons";

export function StorefrontFooter() {
  return (
    <footer className="bg-[#352A24] text-[#E9DFD1] pt-16 pb-12 border-t border-[#927B6B]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8 pb-12 border-b border-[#927B6B]/20">
          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block">
              <span className="font-heading text-3xl font-bold tracking-[0.25em] text-[#F5F0E8]">
                AAZHI
              </span>
              <span className="block text-[9px] uppercase tracking-[0.35em] text-[#806C59] mt-0.5 font-sans">
                Haute Couture & Atelier
              </span>
            </Link>
            <p className="text-xs text-[#E9DFD1]/80 max-w-sm font-light leading-relaxed">
              Handcrafted Indian couture celebrating textile heritage, bespoke bridal elegance, and modern individuality. Designed and tailored in Chennai.
            </p>
            <div className="pt-2 flex items-center gap-4 text-[#E9DFD1]/70">
              <a
                href="https://instagram.com/aazhi_designer_studio"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F5F0E8] transition-colors"
                aria-label="Instagram"
              >
                <InstagramIcon className="w-4 h-4" />
              </a>
              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F5F0E8] transition-colors"
                aria-label="WhatsApp"
              >
                <Phone className="w-4 h-4" />
              </a>
              <a
                href="mailto:contact@aazhi.studio"
                className="hover:text-[#F5F0E8] transition-colors"
                aria-label="Email"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Shop Col */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F5F0E8] font-sans">
              Collection
            </h4>
            <ul className="space-y-2 text-xs text-[#E9DFD1]/75 font-light">
              <li>
                <Link href="/shop?sort=newest" className="hover:text-white transition-colors">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link href="/shop?category=designer-blouses" className="hover:text-white transition-colors">
                  Designer Blouses
                </Link>
              </li>
              <li>
                <Link href="/shop?category=handloom-sarees" className="hover:text-white transition-colors">
                  Handloom Sarees
                </Link>
              </li>
              <li>
                <Link href="/shop?category=custom-kurtis" className="hover:text-white transition-colors">
                  Custom Kurtis
                </Link>
              </li>
              <li>
                <Link href="/collections" className="hover:text-white transition-colors">
                  All Collections
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Service Col */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F5F0E8] font-sans">
              Client Service
            </h4>
            <ul className="space-y-2 text-xs text-[#E9DFD1]/75 font-light">
              <li>
                <Link href="/track-order" className="hover:text-white transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-white transition-colors">
                  My Account
                </Link>
              </li>
              <li>
                <Link href="/shipping-policy" className="hover:text-white transition-colors">
                  Shipping & Delivery
                </Link>
              </li>
              <li>
                <Link href="/returns-refunds" className="hover:text-white transition-colors">
                  Returns & Alterations
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* Boutique Atelier Col */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F5F0E8] font-sans">
              The Atelier
            </h4>
            <div className="space-y-2.5 text-xs text-[#E9DFD1]/75 font-light">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#927B6B] mt-0.5 flex-shrink-0" />
                <span>142, TTK Road, Alwarpet, Chennai 600018</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#927B6B] flex-shrink-0" />
                <span>+91 98765 43210</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#927B6B] flex-shrink-0" />
                <span>chennai@aazhi.studio</span>
              </div>
              <div className="pt-2">
                <Link
                  href="/login"
                  className="text-[11px] text-[#806C59] hover:text-[#E9DFD1] transition-colors underline"
                >
                  Boutique Management Login →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#806C59] gap-4 font-light">
          <p>© {new Date().getFullYear()} AAZHI Designer Studio. All rights reserved.</p>
          <p className="tracking-widest uppercase text-[10px]">
            Crafted for Luxury Indian Fashion
          </p>
        </div>
      </div>
    </footer>
  );
}
