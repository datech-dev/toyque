import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { InstagramIcon } from "@/components/shared/icons";

interface InstagramGalleryProps {
  handle?: string;
  url?: string;
  images?: string[];
}

export function InstagramGallery({
  handle = "@ruhaaura.store",
  url = "https://instagram.com/ruhaaura.store",
  images = [
    "/products/catalog/insta_1.webp",
    "/products/catalog/insta_2.webp",
    "/products/catalog/insta_3.webp",
    "/products/catalog/insta_4.webp",
  ],
}: InstagramGalleryProps) {
  return (
    <section className="py-16 sm:py-20 bg-[#FAF8F4] border-b border-[#EAE4DC] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-xl mx-auto mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#EAE4DC] text-xs uppercase tracking-widest text-[#B38B45] font-bold shadow-2xs mb-3">
            <InstagramIcon className="w-3.5 h-3.5" />
            <span>Community &amp; Stories</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-4xl font-normal text-[#202321] tracking-tight">
            Follow Our Journey on <span className="italic font-serif text-[#B38B45]">Instagram</span>
          </h2>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#B38B45] transition-colors mt-2"
          >
            <span>{handle}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Gallery Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {images.slice(0, 4).map((imgUrl, idx) => (
            <a
              key={idx}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square overflow-hidden rounded-2xl bg-white border border-[#EAE4DC] block shadow-xs hover:border-[#C6A66B] hover:shadow-md transition-all"
            >
              <Image
                src={imgUrl}
                alt={`Ruha Aura Moment ${idx + 1}`}
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-[#202321]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <div className="w-10 h-10 rounded-full bg-white text-[#202321] flex items-center justify-center shadow-lg transform scale-75 group-hover:scale-100 transition-transform">
                  <InstagramIcon className="w-5 h-5 text-[#B38B45]" />
                </div>
              </div>
            </a>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-10">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-[#202321] text-[#202321] px-6 py-3 rounded-xl text-xs font-bold tracking-wider uppercase hover:bg-[#202321] hover:text-white transition-all shadow-2xs"
          >
            <InstagramIcon className="w-4 h-4" />
            <span>Visit @ruhaaura.store</span>
          </a>
        </div>
      </div>
    </section>
  );
}
