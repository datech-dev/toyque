"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

interface HeroBannerProps {
  heading?: string;
  subheading?: string;
  ctaText?: string;
  ctaLink?: string;
  desktopImage?: string;
  mobileImage?: string;
}

export function HeroBanner({
  heading = "Tradition, Reimagined.",
  subheading = "Discover thoughtfully designed fashion that celebrates individuality.",
  ctaText = "EXPLORE COLLECTION",
  ctaLink = "/shop",
  desktopImage = "/images/banner_image.png",
  mobileImage = "/images/banner_image.png",
}: HeroBannerProps) {
  return (
    <section className="relative w-full h-[85vh] min-h-[580px] max-h-[850px] overflow-hidden bg-[#352A24]">
      {/* Background Campaign Image — Desktop */}
      <div className="hidden sm:block absolute inset-0">
        <Image
          src={desktopImage}
          alt="AAZHI Couture Campaign"
          fill
          priority
          sizes="100vw"
          className="object-cover object-top opacity-90 scale-100 transition-transform duration-1000 ease-out hover:scale-105"
        />
      </div>

      {/* Background Campaign Image — Mobile */}
      <div className="sm:hidden absolute inset-0">
        <Image
          src={mobileImage}
          alt="AAZHI Couture Campaign"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-90"
        />
      </div>

      {/* Luxury Editorial Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#352A24]/90 via-[#352A24]/40 to-[#352A24]/20 sm:bg-gradient-to-r sm:from-[#352A24]/90 sm:via-[#352A24]/50 sm:to-transparent" />

      {/* Hero Content Container */}
      <div className="relative h-full max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 flex flex-col justify-end sm:justify-center pb-16 sm:pb-0">
        <div className="max-w-xl text-white space-y-4 sm:space-y-6 animate-slide-up-fade">
          <div className="inline-flex items-center gap-2">
            <span className="h-px w-8 bg-[#927B6B]" />
            <span className="text-xs uppercase tracking-[0.3em] text-[#E9DFD1] font-medium font-sans">
              Atelier Collection 2026
            </span>
          </div>

          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.1] tracking-tight">
            {heading}
          </h1>

          <p className="text-sm sm:text-base text-[#E9DFD1]/90 font-light max-w-md leading-relaxed">
            {subheading}
          </p>

          <div className="pt-2 sm:pt-4">
            <Link
              href={ctaLink}
              className="group inline-flex items-center gap-3 bg-[#F5F0E8] text-[#352A24] px-8 py-3.5 text-xs font-semibold tracking-[0.2em] uppercase transition-all duration-300 hover:bg-[#713D45] hover:text-white hover:shadow-lg"
            >
              <span>{ctaText}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

