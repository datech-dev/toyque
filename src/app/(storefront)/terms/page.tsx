export const metadata = {
  title: "Terms and Conditions | AAZHI",
  description: "Terms and conditions governing purchases and custom tailoring at AAZHI Designer Studio.",
};

export default function TermsPage() {
  return (
    <div className="bg-[#F5F0E8] min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-1">
            Legal Terms
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#352A24]">
            Terms and Conditions
          </h1>
          <div className="w-12 h-px bg-[#713D45] mt-3" />
        </div>

        <div className="bg-white p-8 rounded-xl border border-[#927B6B]/20 shadow-sm space-y-6 text-xs text-[#806C59] font-light leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              1. Platform Usage
            </h2>
            <p>
              By accessing the AAZHI online store (aazhi.studio or affiliated domains), you agree to comply with our conditions of sale, privacy guidelines, and studio policies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              2. Authentic Handcrafted Variations
            </h2>
            <p>
              Due to the authentic artisanal nature of handloom silk weaving, natural dye extraction, and hand zardosi embroidery, subtle variations in thread texture, motif alignment, or sheen are natural markers of handmade authenticity rather than defects.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              3. Pricing & Inventory
            </h2>
            <p>
              All prices are listed in Indian Rupees (INR) and are inclusive of standard taxes. While we maintain live stock synchronization, in rare events where two concurrent customers request the final available unit of an artisan fabric, priority is determined by order timestamp, and any unfulfilled amount is refunded immediately.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              4. Governing Law & Jurisdiction
            </h2>
            <p>
              All agreements and purchases through this website shall be governed by and interpreted in accordance with the laws of India, subject to the jurisdiction of the courts in Chennai, Tamil Nadu.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

