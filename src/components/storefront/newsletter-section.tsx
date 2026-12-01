"use client";

import { useState } from "react";
import { Mail, CheckCircle2, Loader2, ArrowRight } from "lucide-react";
import { toast } from "sonner";

interface NewsletterSectionProps {
  heading?: string;
  subheading?: string;
}

export function NewsletterSection({
  heading = "Join the Ruha Aura Circle",
  subheading = "Receive intimate previews of new toy drops, festive accessory launches, and special community discounts.",
}: NewsletterSectionProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/storefront/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (res.ok) {
        setSubscribed(true);
        toast.success(data.message || "Thank you for joining the Ruha Aura circle.");
      } else {
        toast.error(data.error || "Subscription failed. Please try again.");
      }
    } catch {
      toast.error("An error occurred while connecting. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-20 bg-[#FDFBF7] border-b border-[#EAE4DC]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="w-10 h-10 rounded-full bg-[#F8F4EE] text-[#9A6B00] flex items-center justify-center mx-auto mb-4">
          <Mail className="w-5 h-5" />
        </div>

        <h2 className="font-heading text-3xl sm:text-4xl font-normal text-[#1F2421] tracking-tight">
          {heading}
        </h2>

        <p className="mt-2 text-xs sm:text-sm text-[#6B7280] font-light max-w-lg mx-auto leading-relaxed">
          {subheading}
        </p>

        {subscribed ? (
          <div className="mt-8 p-4 bg-[#F8F4EE] rounded-lg inline-flex items-center gap-2.5 text-[#1F2421] text-xs font-medium animate-fade-in-scale">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Welcome to the Ruha Aura circle. We look forward to sharing our joy with you.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 max-w-md mx-auto">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                required
                className="flex-1 bg-white border border-[#EAE4DC] rounded px-4 py-3 text-xs sm:text-sm text-[#1F2421] placeholder-[#6B7280] outline-none focus:border-[#D4AF37] transition-colors"
              />
              <button
                type="submit"
                disabled={loading}
                className="bg-[#1F2421] text-white px-6 py-3 text-xs font-semibold tracking-widest uppercase hover:bg-[#1F2421]/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 rounded"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Subscribe</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-[#6B7280] mt-3 font-light">
              We respect your privacy. Unsubscribe at any time. No spam, ever.
            </p>
          </form>
        )}
      </div>
    </section>
  );
}

