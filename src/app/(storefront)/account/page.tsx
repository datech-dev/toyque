import Link from "next/link";
import { User, Package, Heart, MapPin, Truck, Phone, ArrowRight } from "lucide-react";

export default function AccountHubPage() {
  return (
    <div className="bg-[#F5F0E8] min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-12">
          <div className="w-16 h-16 rounded-full bg-[#E9DFD1] text-[#713D45] flex items-center justify-center mx-auto mb-3">
            <User className="w-8 h-8" />
          </div>
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-1">
            Client Atelier Portal
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#352A24]">
            My Account & Curations
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Card 1: Order Tracking */}
          <Link
            href="/track-order"
            className="p-6 bg-white rounded-xl border border-[#927B6B]/20 shadow-sm hover:shadow-md transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-lg bg-[#E9DFD1] text-[#713D45] flex items-center justify-center mb-4 group-hover:bg-[#713D45] group-hover:text-white transition-colors">
                <Truck className="w-5 h-5" />
              </div>
              <h2 className="font-heading text-lg font-semibold text-[#352A24] group-hover:text-[#713D45] transition-colors">
                Track Order
              </h2>
              <p className="text-xs text-[#806C59] mt-1.5 font-light">
                Monitor real-time progress of your custom tailoring and dispatch timeline.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-[#713D45] uppercase tracking-wider">
              <span>Track Now</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>

          {/* Card 2: Wishlist */}
          <Link
            href="/account/wishlist"
            className="p-6 bg-white rounded-xl border border-[#927B6B]/20 shadow-sm hover:shadow-md transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-lg bg-[#E9DFD1] text-[#713D45] flex items-center justify-center mb-4 group-hover:bg-[#713D45] group-hover:text-white transition-colors">
                <Heart className="w-5 h-5" />
              </div>
              <h2 className="font-heading text-lg font-semibold text-[#352A24] group-hover:text-[#713D45] transition-colors">
                Saved Wishlist
              </h2>
              <p className="text-xs text-[#806C59] mt-1.5 font-light">
                View saved couture silhouettes, bridal blouses, and handwoven silks.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-[#713D45] uppercase tracking-wider">
              <span>View Wishlist</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>

          {/* Card 3: Custom Garments & Consultations */}
          <Link
            href="/contact"
            className="p-6 bg-white rounded-xl border border-[#927B6B]/20 shadow-sm hover:shadow-md transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-lg bg-[#E9DFD1] text-[#713D45] flex items-center justify-center mb-4 group-hover:bg-[#713D45] group-hover:text-white transition-colors">
                <Phone className="w-5 h-5" />
              </div>
              <h2 className="font-heading text-lg font-semibold text-[#352A24] group-hover:text-[#713D45] transition-colors">
                Bespoke Consultations
              </h2>
              <p className="text-xs text-[#806C59] mt-1.5 font-light">
                Schedule a private salon appointment at our Alwarpet, Chennai studio.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-[#713D45] uppercase tracking-wider">
              <span>Book Appointment</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>

          {/* Card 4: Boutique Staff Portal */}
          <Link
            href="/dashboard"
            className="p-6 bg-[#E9DFD1]/50 rounded-xl border border-[#927B6B]/30 shadow-sm hover:shadow-md transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-lg bg-[#352A24] text-white flex items-center justify-center mb-4">
                <Package className="w-5 h-5" />
              </div>
              <h2 className="font-heading text-lg font-semibold text-[#352A24] group-hover:text-[#713D45] transition-colors">
                Boutique Management
              </h2>
              <p className="text-xs text-[#806C59] mt-1.5 font-light">
                Staff portal for inventory, POS orders, customer CRM, and tailor workbench.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-[#352A24] uppercase tracking-wider">
              <span>Open Staff Suite</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

