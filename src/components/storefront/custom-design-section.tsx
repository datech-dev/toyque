import Link from "next/link";
import { MessageCircle, Scissors, Sparkles, Check } from "lucide-react";

interface CustomDesignProps {
  enabled?: boolean;
  heading?: string;
  description?: string;
  whatsappNumber?: string;
  whatsappMessage?: string;
}

export function CustomDesignSection({
  enabled = true,
  heading = "Designed Around You.",
  description = "Experience bespoke couture tailored exclusively to your unique measurements, fabric preferences, and design vision. From bridal ensembles to custom blouses, our atelier crafts your dream silhouette.",
  whatsappNumber = "+91 98765 43210",
  whatsappMessage = "Hello AAZHI Designer Studio, I would like to enquire about bespoke bridal & custom tailoring services.",
}: CustomDesignProps) {
  if (!enabled) return null;

  const cleanPhone = whatsappNumber.replace(/[^0-9]/g, "");
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <section className="py-20 bg-[#F5F0E8] border-b border-[#927B6B]/15">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E9DFD1] text-[#713D45] text-xs font-semibold uppercase tracking-widest font-sans mb-4">
          <Scissors className="w-3.5 h-3.5" />
          <span>Bespoke Tailoring & Couture</span>
        </div>

        {/* Heading */}
        <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-normal text-[#352A24] tracking-tight">
          {heading}
        </h2>

        <p className="mt-4 text-sm sm:text-base text-[#806C59] font-light max-w-2xl mx-auto leading-relaxed">
          {description}
        </p>

        {/* Benefits list */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 my-10 max-w-3xl mx-auto text-left">
          <div className="p-4 rounded-lg bg-white/60 border border-[#927B6B]/20">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#352A24] uppercase tracking-wider">
              <Check className="w-4 h-4 text-[#713D45]" />
              <span>Personal Consultation</span>
            </div>
            <p className="text-xs text-[#806C59] mt-1.5 font-light">
              One-on-one styling guidance for weddings and celebratory occasions.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-white/60 border border-[#927B6B]/20">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#352A24] uppercase tracking-wider">
              <Check className="w-4 h-4 text-[#713D45]" />
              <span>Precise Master Fitting</span>
            </div>
            <p className="text-xs text-[#806C59] mt-1.5 font-light">
              Detailed 10-point measurement profiles approved by our master tailor.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-white/60 border border-[#927B6B]/20">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#352A24] uppercase tracking-wider">
              <Check className="w-4 h-4 text-[#713D45]" />
              <span>Authentic Zardosi</span>
            </div>
            <p className="text-xs text-[#806C59] mt-1.5 font-light">
              Pure raw silks, antique zari motifs, and intricate pearl detailing.
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-3 bg-[#713D45] text-white px-8 py-3.5 text-xs font-semibold tracking-[0.2em] uppercase transition-all duration-300 hover:bg-[#713D45]/90 hover:shadow-lg"
          >
            <MessageCircle className="w-4 h-4 fill-current" />
            <span>ENQUIRE VIA WHATSAPP</span>
          </a>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 border border-[#352A24] text-[#352A24] px-7 py-3.5 text-xs font-semibold tracking-[0.2em] uppercase hover:bg-[#352A24] hover:text-white transition-colors"
          >
            <span>Book Studio Visit</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

