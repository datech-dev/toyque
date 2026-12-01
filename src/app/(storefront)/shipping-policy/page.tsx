export const metadata = {
  title: "Shipping & Delivery Policy | Ruha Aura",
  description: "Learn about Ruha Aura's domestic shipping timelines, packaging, and real-time delivery tracking.",
};

export default function ShippingPolicyPage() {
  return (
    <div className="bg-[#FDFBF7] min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <span className="text-xs uppercase tracking-[0.3em] text-[#6B7280] font-medium font-sans block mb-1">
            Shipping Information
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#1F2421]">
            Shipping & Delivery Policy
          </h1>
          <div className="w-12 h-px bg-[#1F2421] mt-3" />
        </div>

        <div className="bg-white p-8 rounded-xl border border-[#EAE4DC] shadow-sm space-y-6 text-xs text-[#6B7280] font-light leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              1. Domestic Shipping Across India
            </h2>
            <p>
              Ruha Aura provides <strong>complimentary standard shipping</strong> on all orders above ₹499 across India. For orders below ₹499, a nominal flat delivery charge of ₹49 is applied at checkout.
            </p>
            <p>
              We partner with India&apos;s leading courier services—including BlueDart, DTDC, and Delhivery—to guarantee safe, shock-absorbent packaging and prompt doorstep delivery.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              2. Processing & Dispatch Timelines
            </h2>
            <p>
              • <strong>In-Stock Orders:</strong> Dispatched from our central fulfillment hub within <strong>24 to 48 business hours</strong> following order confirmation.
            </p>
            <p>
              • <strong>Delivery Lead Times:</strong> Metro destinations typically arrive within 2 to 4 business days. Non-metro and regional locations arrive within 4 to 7 business days.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              3. Real-Time Order Tracking
            </h2>
            <p>
              The moment your parcel is scanned by our logistics partners, an automated tracking link and AWB number are dispatched to your registered WhatsApp number and email.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
