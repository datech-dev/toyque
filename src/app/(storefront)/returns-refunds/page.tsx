export const metadata = {
  title: "Returns & Alterations Policy | AAZHI",
  description: "Learn about AAZHI's alteration guarantees, return policies for custom garments, and exchange timelines.",
};

export default function ReturnsRefundsPage() {
  return (
    <div className="bg-[#F5F0E8] min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-1">
            Client Policies
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#352A24]">
            Returns, Exchanges & Alteration Policy
          </h1>
          <div className="w-12 h-px bg-[#713D45] mt-3" />
        </div>

        <div className="bg-white p-8 rounded-xl border border-[#927B6B]/20 shadow-sm space-y-6 text-xs text-[#806C59] font-light leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              1. Bespoke & Tailored Garments
            </h2>
            <p>
              Due to the personalized nature of custom-made bridal blouses, embroidered couture, and made-to-measure kurtis, we cannot offer monetary refunds once fabric has been cut or embroidered.
            </p>
            <p>
              However, we guarantee our <strong>Perfect Fit Assurance</strong>: we offer complimentary minor alterations within 7 days of garment receipt at our Chennai atelier or via return courier. All our tailored pieces feature generous 2-inch inner side margins.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              2. Handloom Sarees & Unstitched Pieces
            </h2>
            <p>
              Pure handloom sarees and unstitched fabrics may be returned or exchanged within 5 business days of delivery, provided the saree remains unused, unwashed, with original tags intact and fall/pico unworked.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              3. Initiating an Alteration or Return
            </h2>
            <p>
              To request an alteration or exchange, please message our studio concierge on WhatsApp (+91 98765 43210) or email returns@aazhi.studio with your Order Number and photos of the garment.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              4. Refund Processing
            </h2>
            <p>
              Eligible refunds for approved returns are credited back to the original payment source within 5 to 7 business days following inspection at our studio.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

