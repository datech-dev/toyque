import Link from "next/link";
import { MessageCircle, Gift, Sparkles, Check } from "lucide-react";

interface CustomDesignProps {
  enabled?: boolean;
  heading?: string;
  description?: string;
  whatsappNumber?: string;
  whatsappMessage?: string;
}

export function CustomDesignSection({
  enabled = true,
  heading = "Concierge Gifting & Return Hampers",
  description = "Planning a celebration, return gifts for children, or special festive hampers? Connect directly with our Toyque curation concierge for bespoke packs and custom selections.",
  whatsappNumber = "+91 98765 43210",
  whatsappMessage = "Hi Toyque, I would like to enquire about bespoke gifting and party hampers.",
}: CustomDesignProps) {
  if (!enabled) return null;

  const cleanPhone = whatsappNumber.replace(/[^0-9]/g, "");
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <section className="py-20 bg-[#FDFBF7] border-b border-[#EAE4DC]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F8F4EE] text-[#9A6B00] text-xs font-semibold uppercase tracking-widest font-sans mb-4">
          <Gift className="w-3.5 h-3.5" />
          <span>Curated Gifting & Hampers</span>
        </div>

        {/* Heading */}
        <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-normal text-[#1F2421] tracking-tight">
          {heading}
        </h2>

        <p className="mt-4 text-sm sm:text-base text-[#6B7280] font-light max-w-2xl mx-auto leading-relaxed">
          {description}
        </p>

        {/* Benefits list */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 my-10 max-w-3xl mx-auto text-left">
          <div className="p-4 rounded-lg bg-white/60 border border-[#EAE4DC]">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1F2421] uppercase tracking-wider">
              <Check className="w-4 h-4 text-[#9A6B00]" />
              <span>Personal Consultation</span>
            </div>
            <p className="text-xs text-[#6B7280] mt-1.5 font-light">
              One-on-one styling guidance for weddings and celebratory occasions.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-white/60 border border-[#EAE4DC]">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1F2421] uppercase tracking-wider">
              <Check className="w-4 h-4 text-[#9A6B00]" />
              <span>Bespoke Gift Curation</span>
            </div>
            <p className="text-xs text-[#6B7280] mt-1.5 font-light">
              Personalized birthday hampers &amp; party favours curated by age group.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-white/60 border border-[#EAE4DC]">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1F2421] uppercase tracking-wider">
              <Check className="w-4 h-4 text-[#9A6B00]" />
              <span>Child-Safe Materials</span>
            </div>
            <p className="text-xs text-[#6B7280] mt-1.5 font-light">
              Non-toxic finishes, smooth rounded edges, and durable heirloom quality.
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-3 bg-[#1F2421] text-white px-8 py-3.5 text-xs font-semibold tracking-[0.2em] uppercase transition-all duration-300 hover:bg-[#1F2421]/90 hover:shadow-lg"
          >
            <MessageCircle className="w-4 h-4 fill-current" />
            <span>ENQUIRE VIA WHATSAPP</span>
          </a>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 border border-[#1F2421] text-[#1F2421] px-7 py-3.5 text-xs font-semibold tracking-[0.2em] uppercase hover:bg-[#1F2421] hover:text-white transition-colors"
          >
            <span>Book Studio Visit</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

