export const metadata = {
  title: "Returns & Refunds Policy | Ruha Aura",
  description: "Learn about Ruha Aura's 7-day hassle-free return guarantees, exchange process, and refund timelines for toys, hair accessories, and jewellery.",
};

export default function ReturnsRefundsPage() {
  return (
    <div className="bg-[#FDFBF7] min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <span className="text-xs uppercase tracking-[0.3em] text-[#6B7280] font-medium font-sans block mb-1">
            Customer Guarantee
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#1F2421]">
            Returns, Exchanges & Refunds Policy
          </h1>
          <div className="w-12 h-px bg-[#1F2421] mt-3" />
        </div>

        <div className="bg-white p-8 rounded-xl border border-[#EAE4DC] shadow-sm space-y-6 text-xs text-[#6B7280] font-light leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              1. 7-Day Hassle-Free Returns
            </h2>
            <p>
              At Ruha Aura, your satisfaction and your child&apos;s delight are our top priorities. You may initiate a return or exchange within <strong>7 days</strong> of order delivery.
            </p>
            <p>
              To be eligible for a full refund or exchange, items must be unused, in their original brand packaging, with all child-safe product tags, security labels, and accessories intact.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              2. Hygiene & Safety Exclusions
            </h2>
            <p>
              For hygiene reasons, intimate hair scrunchies and pierced earrings that have been unsealed or worn cannot be returned unless received in a damaged or defective condition.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              3. Damaged or Transit-Impacted Deliveries
            </h2>
            <p>
              In the unlikely event an item arrives broken or with missing pieces, please alert us within 48 hours of delivery. We will arrange a complimentary pickup and immediately dispatch a brand-new replacement at zero extra cost.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              4. How to Request a Return or Exchange
            </h2>
            <p>
              To initiate a return, message our Ruha Aura concierge on WhatsApp (<strong>+91 98765 43210</strong>) or email <strong>hello@ruhaaura.com</strong> with your Order Number and photos of the item in its packaging.
            </p>
            <p>
              Upon receiving and inspecting the returned item at our fulfillment hub, refunds are credited to the original payment source within 5 to 7 banking days.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
