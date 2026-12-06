"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

const MINIMAL_FOOTER_PREFIXES = ["/checkout", "/order-invoice", "/order-confirmation"];

export function StorefrontFooter() {
  const pathname = usePathname();
  const isMinimalFooter = MINIMAL_FOOTER_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (isMinimalFooter) {
    return (
      <footer className="bg-[#200615] text-[#ba998c] py-3.5 px-4 text-center text-[11px]">
        <span>&copy; {new Date().getFullYear()} Toyque &middot; </span>
        <Link href="/privacy-policy" className="underline hover:text-[#fff8ee]">
          Privacy
        </Link>
        <span> &middot; </span>
        <Link href="/returns-refunds" className="underline hover:text-[#fff8ee]">
          Returns
        </Link>
        <span> &middot; </span>
        <a
          href="https://wa.me/918220431210"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-[#fff8ee]"
        >
          WhatsApp Support
        </a>
      </footer>
    );
  }

  return (
    <footer className="footer-modern">
      <div className="footer-modern-grid">
        {/* Col 1: Brand Info */}
        <div className="footer-col-brand">
          <div className="bg-white/95 rounded-xl px-3 py-2 shadow-sm inline-flex items-center mb-3">
            <div className="relative w-36 h-10 flex items-center">
              <Image
                src="/images/toyque-logo.png"
                alt="Toyque logo"
                fill
                sizes="144px"
                className="object-contain object-left"
                unoptimized
              />
            </div>
          </div>
          <p>
            Handcrafted jewellery, hair accessories, and sensory kids&apos; toys crafted for everyday joy.
          </p>
        </div>

        {/* Col 2: Explore */}
        <div className="footer-col">
          <h4>Explore</h4>
          <ul>
            <li><Link href="/shop">All Products</Link></li>
            <li><Link href="/shop?category=jewellery">Jewellery</Link></li>
            <li><Link href="/shop?category=hair-accessories">Hair Accessories</Link></li>
            <li><Link href="/shop?category=kids-toys">Kids&apos; Toys</Link></li>
            <li><Link href="/#about">Our Story</Link></li>
          </ul>
        </div>

        {/* Col 3: Help */}
        <div className="footer-col">
          <h4>Help</h4>
          <ul>
            <li><Link href="/account/wishlist">Saved Favourites</Link></li>
            <li><Link href="/track-order">Track Order</Link></li>
            <li><Link href="/shipping-policy">Shipping Policy</Link></li>
            <li><Link href="/returns-refunds">Returns &amp; Care</Link></li>
            <li><Link href="/contact">Contact Us</Link></li>
          </ul>
        </div>

        {/* Col 4: Customer Care & Payments */}
        <div className="footer-col">
          <h4>Customer Care</h4>
          <p style={{ fontSize: "12px", color: "#ffffff", marginBottom: "8px", lineHeight: "1.5" }}>
            <a href="mailto:toyque.store@gmail.com" style={{ color: "#f5eee6", textDecoration: "underline" }}>
              toyque.store@gmail.com
            </a>
            <br />
            WhatsApp:{" "}
            <a href="https://wa.me/918220431210" target="_blank" rel="noopener noreferrer" style={{ color: "#f5eee6", textDecoration: "underline" }}>
              +91 82204 31210
            </a>
          </p>

          <div className="footer-payment-badges">
            <span className="payment-badge">UPI</span>
            <span className="payment-badge">GPay</span>
            <span className="payment-badge">Paytm</span>
            <span className="payment-badge">COD</span>
          </div>
        </div>
      </div>

      <div className="footer-modern-bottom">
        <span>&copy; {new Date().getFullYear()} Toyque. Free delivery over ₹499.</span>
        <a href="#" style={{ color: "#e2b89a", textDecoration: "none" }}>
          Back to top &uarr;
        </a>
      </div>
    </footer>
  );
}
