export const metadata = {
  title: "Privacy Policy | Ruha Aura",
  description: "Privacy policy for Ruha Aura customer information, secure payment handling, and e-commerce shopping.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-[#FDFBF7] min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <span className="text-xs uppercase tracking-[0.3em] text-[#6B7280] font-medium font-sans block mb-1">
            Privacy & Trust
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#1F2421]">
            Privacy Policy
          </h1>
          <div className="w-12 h-px bg-[#1F2421] mt-3" />
        </div>

        <div className="bg-white p-8 rounded-xl border border-[#EAE4DC] shadow-sm space-y-6 text-xs text-[#6B7280] font-light leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              1. Information We Collect
            </h2>
            <p>
              When you browse our storefront, create an account, purchase products, or opt in to order status alerts, we collect customer identification information (name, phone number, email address, delivery shipping address) necessary to fulfill and ship your orders.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              2. Payment Security
            </h2>
            <p>
              We do not store or process debit/credit card numbers or UPI MPINs on our servers. All digital transactions are securely processed through RBI-authorized payment gateways featuring PCI-DSS compliant 256-bit SSL encryption.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              3. Communication & Marketing Consent
            </h2>
            <p>
              Transactional messages regarding order confirmations, shipping tracking numbers, and delivery updates are sent via SMS or WhatsApp with verified consent. You may opt out of promotional newsletters at any time.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              4. Contact Our Data Protection Team
            </h2>
            <p>
              If you have any questions or wish to request data deletion, contact us at <strong>hello@ruhaaura.com</strong>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
