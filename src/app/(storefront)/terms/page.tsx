export const metadata = {
  title: "Terms and Conditions | Ruha Aura",
  description: "Terms and conditions governing purchases of toys, hair accessories, and jewellery at Ruha Aura.",
};

export default function TermsPage() {
  return (
    <div className="bg-[#FDFBF7] min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <span className="text-xs uppercase tracking-[0.3em] text-[#6B7280] font-medium font-sans block mb-1">
            Legal Terms
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#1F2421]">
            Terms and Conditions
          </h1>
          <div className="w-12 h-px bg-[#1F2421] mt-3" />
        </div>

        <div className="bg-white p-8 rounded-xl border border-[#EAE4DC] shadow-sm space-y-6 text-xs text-[#6B7280] font-light leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              1. Platform Usage
            </h2>
            <p>
              By accessing the Ruha Aura online store (<strong>ruhaaura.com</strong> or affiliated domains), you agree to comply with our conditions of sale, shipping policies, and privacy guidelines.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              2. Product Accuracy & Child Safety
            </h2>
            <p>
              We strive to display product colors, textures, dimensions, and age suitability recommendations as accurately as possible. Due to screen calibration differences and natural variations in organic wood grains or fabric dyes, slight variations may occur.
            </p>
            <p>
              Please adhere to specified age guidelines (0–2Y, 3–5Y, 6–8Y, 9+Y) for developmental toys and small accessory parts.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              3. Pricing & Order Confirmation
            </h2>
            <p>
              All prices listed are in Indian Rupees (INR) and inclusive of applicable GST taxes. Orders are confirmed upon receipt of valid payment confirmation or Cash on Delivery order authorization.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
