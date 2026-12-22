import Link from "next/link";
import { Lock, ArrowRight, MessageCircle, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import {
  checkBulkBuyerAccess,
  getBulkCatalog,
  getBulkWhatsAppNumber,
} from "@/services/bulk-buyer.service";
import { BulkCatalogClient } from "@/components/storefront/BulkCatalogClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Bulk Buyers Portal",
  description: "Exclusive wholesale & return gift catalogue for approved bulk buyers.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function BulkBuyersPage() {
  const user = await getCurrentUser();
  const whatsappNumber = await getBulkWhatsAppNumber();

  // Gate 1: Must be signed in
  if (!user) {
    return (
      <div className="bg-[#EDF3FF]/40 min-h-[70vh] flex items-center justify-center py-16 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#E2E5F0] p-8 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-[#1E2251]/10 text-[#1E2251] flex items-center justify-center mx-auto mb-4 border border-[#E2E5F0]">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#1E2251] mb-2">
            Bulk Buyers Portal
          </h1>
          <p className="text-xs text-[#4A4F78] mb-6 leading-relaxed">
            This wholesale &amp; return gift catalogue is reserved for approved bulk buyers. Please sign in with your approved account to view pricing and stock.
          </p>
          <div className="space-y-3">
            <Link
              href="/login?callbackUrl=/bulk"
              className="w-full py-3 px-4 text-xs font-bold tracking-wider uppercase text-[#1E2251] bg-[#FFC93C] rounded-xl hover:bg-[#F5B400] transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <span>Sign In to Bulk Portal</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                "Hi! We are a return gift / bulk buyer company and would like to request access to the Bulk Buyers Portal."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 text-xs font-bold text-white bg-[#25D366] rounded-xl hover:bg-[#1EB956] transition-colors flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Request Access on WhatsApp</span>
            </a>
            <Link
              href="/shop"
              className="text-xs text-[#4A4F78] hover:underline block text-center pt-2"
            >
              Back to regular store &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Must be an approved bulk buyer (or internal staff previewing)
  const access = await checkBulkBuyerAccess(user.id);

  if (!access.allowed) {
    return (
      <div className="bg-[#EDF3FF]/40 min-h-[70vh] flex items-center justify-center py-16 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#E2E5F0] p-8 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-4 border border-amber-200">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#1E2251] mb-2">
            Approval Required
          </h1>
          <p className="text-xs text-[#4A4F78] mb-6 leading-relaxed">
            Your account (<strong>{user.email}</strong>) does not currently have Bulk Buyer access enabled. Wholesale pricing and MOQ catalogues are only available to approved return gift and bulk partners.
          </p>
          <div className="space-y-3">
            <a
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                `Hi! Please approve my account (${user.email}) for access to the Bulk Buyers Portal.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 text-xs font-bold text-white bg-[#25D366] rounded-xl hover:bg-[#1EB956] transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Request Approval on WhatsApp</span>
            </a>
            <Link
              href="/account"
              className="w-full py-2.5 px-4 text-xs font-bold text-[#1E2251] bg-[#EDF3FF] rounded-xl hover:bg-[#E2E5F0] transition-colors flex items-center justify-center gap-2"
            >
              <span>Go to My Account</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Authorized: Fetch wholesale catalog strictly server-side
  const { products, categories } = await getBulkCatalog();

  return (
    <BulkCatalogClient
      products={products}
      categories={categories}
      whatsappNumber={whatsappNumber}
      customerName={access.customerName}
      isStaffPreview={access.isStaff && !access.isBulkBuyer}
    />
  );
}
