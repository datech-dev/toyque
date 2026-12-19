export const metadata = {
  title: "Returns & Refunds Policy | Toyque",
  description:
    "Read Toyque's Returns, Refunds & Cancellation Policy, including 24-hour claim reporting, unboxing video guidelines, return shipping reimbursement, and refund timelines.",
};

export default function ReturnsRefundsPage() {
  return (
    <div className="bg-[#FDFBF7] min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <span className="text-xs uppercase tracking-[0.3em] text-[#6B7280] font-medium font-sans block mb-1">
            Policy
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-normal text-[#1F2421]">
            Returns &amp; Refunds Policy
          </h1>
          <div className="w-12 h-px bg-[#1F2421] mt-3" />
        </div>

        <div className="bg-white p-8 rounded-xl border border-[#EAE4DC] shadow-sm space-y-6 text-xs text-[#6B7280] font-light leading-relaxed">
          <section className="space-y-2">
            <p>
              Every Toyque order is carefully inspected and packed before dispatch so your toys and gifts arrive safely.
            </p>
            <p>
              In the rare case that an item arrives damaged, defective, incorrect, or with missing pieces, you may request a return and refund in accordance with the verification steps below.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              How to Claim a Damaged, Defective, or Missing Item
            </h2>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#1F2421]">
                1. Reach Out Within 24 Hours of Delivery
              </h3>
              <p>
                Notify our support team within 24 hours of receiving your parcel via:
              </p>
              <p>
                WhatsApp: <strong>6381067878</strong> or the WhatsApp support button on our website.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#1F2421]">
                2. Send Your Order Details
              </h3>
              <p>
                Share your Order ID, a brief description of the problem, and your parcel opening video.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#1F2421]">
                3. Continuous Unboxing Video
              </h3>
              <p>
                To process claims for damaged, defective, missing, or wrong items, we require a single, unedited video recorded from the moment the sealed package is opened until the product and all its contents are clearly visible.
              </p>
              <p>
                Requests submitted without sufficient video proof may require extra verification before they can be approved.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#1F2421]">
                4. Returning the Product
              </h3>
              <p>
                Reverse pickup is currently unavailable. Once your return request is approved, please send the item back to us using a reliable courier service.
              </p>
              <p>
                For verified defective or transit-damaged claims, Toyque will reimburse return courier charges up to ₹70 (matching our standard shipping charge) upon verification of valid return-shipping proof.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#1F2421]">
                5. Inspection &amp; Refund Approval
              </h3>
              <p>
                When the returned parcel arrives at our warehouse, our team will inspect and verify the item&apos;s condition.
              </p>
              <p>
                Approved refunds are processed within 2 working days after receipt and verification. Final approval depends on the reported issue, supporting evidence, product condition, and quality-check review.
              </p>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              Outer Packaging &amp; Box Condition
            </h2>
            <p>
              Cosmetic wear on outer shipping covers, cardboard cartons, or external tins—such as minor dents, scuffs, or transit marks where the product inside remains intact—does not qualify as product damage and is not eligible for a refund.
            </p>
            <p>
              If the toy or product itself is damaged, please raise a claim within 24 hours with the required unboxing video.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              Order Cancellations
            </h2>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#1F2421]">
                Before Dispatch
              </h3>
              <p>
                If you need to cancel an order before it leaves our warehouse, please contact Customer Support as soon as possible.
              </p>
              <p>
                For cancellations completed prior to shipment, eligible refunds are initiated within 1–3 working days of approval.
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#1F2421]">
                After Dispatch
              </h3>
              <p>
                Once an order has been packed, dispatched, or handed over to our courier partner, cancellation may no longer be possible.
              </p>
              <p>
                For assistance with post-dispatch cancellation requests, reach out via WhatsApp or email us at{" "}
                <a
                  href="mailto:toyque@outlook.com"
                  className="text-[#1F2421] underline hover:opacity-80"
                >
                  toyque@outlook.com
                </a>
                . Where applicable, shipping or return transit fees may be deducted from the refund.
              </p>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              Refund Mode &amp; Settlement Timeline
            </h2>
            <p>
              Prepaid order refunds are credited back to the original payment method, subject to your payment gateway or bank&apos;s processing rules.
            </p>
            <p>
              After Toyque initiates a refund, it typically takes 2–7 business days for the amount to appear in your account, depending on your bank, card issuer, or payment provider.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-base font-semibold text-[#1F2421]">
              Additional Notes
            </h2>
            <p>
              All return, cancellation, and refund claims are subject to verification. Toyque reserves the right to decline requests that cannot be verified or do not meet the criteria outlined in this policy.
            </p>
            <p>
              Nothing in this policy restricts any statutory rights or remedies available to you under applicable consumer protection laws.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
