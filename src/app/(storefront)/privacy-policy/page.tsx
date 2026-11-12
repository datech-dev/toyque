export const metadata = {
  title: "Privacy Policy | AAZHI",
  description: "Privacy policy for AAZHI Designer Studio client information and e-commerce shopping.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-[#F5F0E8] min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-1">
            Privacy & Trust
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#352A24]">
            Privacy Policy
          </h1>
          <div className="w-12 h-px bg-[#713D45] mt-3" />
        </div>

        <div className="bg-white p-8 rounded-xl border border-[#927B6B]/20 shadow-sm space-y-6 text-xs text-[#806C59] font-light leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              1. Information We Collect
            </h2>
            <p>
              When you browse our storefront, create an account, purchase garments, or request bespoke fittings, we collect customer identification information (name, phone number, email, delivery address) and bodily measurements required for tailoring.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              2. Payment Security
            </h2>
            <p>
              We do not store or process payment card numbers or bank credentials on our servers. All digital transactions are securely processed through RBI-authorized payment gateways featuring 256-bit SSL encryption.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#352A24]">
              3. Communication & WhatsApp Updates
            </h2>
            <p>
              Your phone number and email are used solely for sharing order confirmations, tailoring milestones, courier tracking links, and studio consultations. We will never sell or rent your personal information to third-party marketers.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

