import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

interface SignatureCollectionProps {
  title?: string;
  subtitle?: string;
  description?: string;
  ctaText?: string;
  ctaLink?: string;
  image?: string;
}

export function SignatureCollection({
  title = "Signature Heritage",
  subtitle = "Vedic Bridal Couture 2026",
  description = "Every thread narrates a chapter of Indian elegance. Handwoven silk, authentic zardosi embroidery, and sculpted silhouettes designed for your most cherished moments.",
  ctaText = "DISCOVER THE ATELIER",
  ctaLink = "/shop?collection=Vedic+Bridal+2026",
  image = "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=1400&q=85",
}: SignatureCollectionProps) {
  return (
    <section className="py-24 bg-[#F8F4EE] border-b border-[#EAE4DC] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#FDFBF7] border border-[#EAE4DC] shadow-md overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
          {/* Magazine Image Half */}
          <div className="lg:col-span-7 relative h-[420px] sm:h-[520px] lg:h-[620px] overflow-hidden bg-[#1F2421]">
            <Image
              src={image}
              alt={title}
              fill
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover object-center transition-transform duration-1000 ease-out hover:scale-105"
            />
            <div className="absolute inset-0 bg-[#1F2421]/10" />
          </div>

          {/* Editorial Content Half */}
          <div className="lg:col-span-5 p-8 sm:p-12 lg:p-16 flex flex-col justify-center space-y-6">
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-[0.3em] text-[#9A6B00] font-semibold font-sans block">
                {title}
              </span>
              <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-normal text-[#1F2421] leading-tight">
                {subtitle}
              </h2>
            </div>

            <div className="w-16 h-px bg-[#1F2421]" />

            <p className="text-sm sm:text-base text-[#6B7280] font-light leading-relaxed">
              {description}
            </p>

            <div className="pt-2">
              <Link
                href={ctaLink}
                className="group inline-flex items-center gap-3 bg-[#1F2421] text-[#FDFBF7] px-8 py-3.5 text-xs font-semibold tracking-[0.2em] uppercase transition-all duration-300 hover:bg-[#1F2421]/90 hover:text-white"
              >
                <span>{ctaText}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

