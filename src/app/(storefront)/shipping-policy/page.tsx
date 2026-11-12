export const metadata = {
  title: "Shipping & Delivery Policy | AAZHI",
  description: "Learn about AAZHI's domestic and international shipping timelines, packaging, and delivery tracking.",
};

export default function ShippingPolicyPage() {
  return (
    <div className="bg-[#F5F0E8] min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-1">
            Client Policies
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#352A24]">
            Shipping & Delivery Policy
          </h1>
          <div className="w-12 h-px bg-[#713D45] mt-3" />
        </div>

        <div className="bg-white p-8 rounded-xl border border-[#927B6B]/20 shadow-sm space-y-6 text-xs text-[#806C59] font-light leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              1. Domestic Shipping Across India
            </h2>
            <p>
              AAZHI provides complimentary standard courier shipping on all orders placed via our official online storefront. We partner with premier logistics providers (BlueDart, DTDC, and Delhivery) to ensure safe, tamper-proof delivery.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              2. Processing & Dispatch Timelines
            </h2>
            <p>
              • <strong>Ready-to-Wear Pieces:</strong> Dispatched from our Chennai studio within 48 to 72 business hours. Delivery within 4 to 7 business days depending on location.
            </p>
            <p>
              • <strong>Custom Blouses & Tailored Creations:</strong> Each bespoke ensemble requires 7 to 10 days of master embroidery and stitch work. Orders are dispatched immediately after stringent quality check approval.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              3. Order Tracking
            </h2>
            <p>
              Once your creation has been dispatched, a courier tracking number and real-time tracking link will be communicated via WhatsApp and Email. You may also track status on our <a href="/track-order" className="text-[#713D45] underline">Track Order</a> portal.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              4. Damaged or Tampered Packaging
            </h2>
            <p>
              If the outer parcel appears damaged or opened at delivery, please do not accept the package or immediately capture photographs and contact our studio helpline (+91 98765 43210).
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

