import Link from "next/link";
import Image from "next/image";

export function StorefrontFooter() {
  return (
    <footer className="footer-modern">
      <div className="footer-modern-grid">
        {/* Col 1: Brand Info */}
        <div className="footer-col-brand">
          <div className="bg-white/95 rounded-xl px-3 py-2 shadow-sm inline-flex items-center mb-3.5">
            <div className="relative w-36 h-9 flex items-center">
              <Image
                src="/images/logo.png"
                alt="Ruha Aura logo"
                fill
                sizes="144px"
                className="object-contain object-left"
              />
            </div>
          </div>
          <p>
            Small treasures. Big smiles. Beautiful handcrafted jewellery, hair accessories, and sensory toys crafted for everyday joy.
          </p>
          <span style={{ fontSize: "11px", letterSpacing: "0.08em", textTransform: "uppercase", color: "#ba998c" }}>
            THE EVERYDAY EDIT
          </span>
        </div>

        {/* Col 2: Explore */}
        <div className="footer-col">
          <h4>Explore</h4>
          <ul>
            <li><Link href="/shop">All Products</Link></li>
            <li><Link href="/shop?category=earrings">Jewellery Collection</Link></li>
            <li><Link href="/shop?category=hair-accessories">Hair Accessories</Link></li>
            <li><Link href="/shop?category=hair-clips">Claw Clips</Link></li>
            <li><Link href="/shop?category=earrings&style=stud">Stud Sets</Link></li>
            <li><Link href="/shop?category=scrunchies">Scrunchies</Link></li>
            <li><Link href="/shop?category=kids-toys">Kids&apos; toys</Link></li>
          </ul>
        </div>

        {/* Col 3: A Little Help */}
        <div className="footer-col">
          <h4>A Little Help</h4>
          <ul>
            <li><Link href="/account/wishlist">Saved Favourites</Link></li>
            <li><Link href="/#about">Our Story</Link></li>
            <li><Link href="/track-order">Track Order</Link></li>
            <li><a href="https://wa.me/918220431210" target="_blank" rel="noopener noreferrer">WhatsApp Support</a></li>
            <li><Link href="/shipping-policy">Shipping &amp; Orders</Link></li>
            <li><Link href="/returns-refunds">Care Guidelines &amp; Returns</Link></li>
          </ul>
        </div>

        {/* Col 4: Customer Care & Payments */}
        <div className="footer-col">
          <h4>Customer Care</h4>
          <p style={{ fontSize: "13px", color: "#ba998c", marginBottom: "12px", lineHeight: "1.5" }}>
            Have questions or need assistance with your order? We are here to help.
          </p>
          <p style={{ fontSize: "13px", color: "#ffffff", marginBottom: "14px", lineHeight: "1.6" }}>
            Email:{" "}
            <a href="mailto:ruhaaura.store@gmail.com" style={{ color: "#f5eee6", textDecoration: "underline" }}>
              ruhaaura.store@gmail.com
            </a>
            <br />
            WhatsApp:{" "}
            <a href="https://wa.me/918220431210" target="_blank" rel="noopener noreferrer" style={{ color: "#f5eee6", textDecoration: "underline" }}>
              +91 82204 31210
            </a>
          </p>

          <div className="footer-payment-badges">
            <span className="payment-badge">UPI</span>
            <span className="payment-badge">Google Pay</span>
            <span className="payment-badge">Paytm</span>
            <span className="payment-badge">COD</span>
          </div>
        </div>
      </div>

      <div className="footer-modern-bottom">
        <span>&copy; {new Date().getFullYear()} Ruha Aura. All rights reserved.</span>
        <span>Handcrafted with love in India &middot; Free delivery on orders over ₹499</span>
        <a href="#" style={{ color: "#e2b89a", textDecoration: "none" }}>
          Back to top &uarr;
        </a>
      </div>
    </footer>
  );
}
