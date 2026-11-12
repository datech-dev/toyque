import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { InstagramIcon } from "@/components/shared/icons";

interface InstagramGalleryProps {
  handle?: string;
  url?: string;
  images?: string[];
}

export function InstagramGallery({
  handle = "@aazhi_designer_studio",
  url = "https://instagram.com/aazhi_designer_studio",
  images = [
    "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&q=80",
    "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&q=80",
    "https://images.unsplash.com/photo-1596783074418-c999c853114d?w=600&q=80",
    "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&q=80",
  ],
}: InstagramGalleryProps) {
  return (
    <section className="py-20 bg-[#E9DFD1]/30 border-b border-[#927B6B]/15 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-xl mx-auto mb-12">
          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.25em] text-[#713D45] font-semibold font-sans mb-2">
            <InstagramIcon className="w-3.5 h-3.5" />
            <span>Editorial Visuals</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-4xl font-normal text-[#352A24] tracking-tight">
            Follow the Atelier
          </h2>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#806C59] hover:text-[#713D45] transition-colors mt-2"
          >
            <span>{handle}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Gallery Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {images.slice(0, 4).map((imgUrl, idx) => (
            <a
              key={idx}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square overflow-hidden rounded bg-[#352A24] block shadow-sm hover:shadow-md transition-shadow"
            >
              <Image
                src={imgUrl}
                alt={`AAZHI Atelier Look ${idx + 1}`}
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-108 opacity-90 group-hover:opacity-100"
              />
              <div className="absolute inset-0 bg-[#352A24]/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <div className="w-10 h-10 rounded-full bg-white/90 text-[#352A24] flex items-center justify-center shadow-lg transform scale-75 group-hover:scale-100 transition-transform">
                  <InstagramIcon className="w-5 h-5" />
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
            className="inline-flex items-center gap-2 border border-[#352A24] text-[#352A24] px-6 py-2.5 text-xs font-semibold tracking-widest uppercase hover:bg-[#352A24] hover:text-white transition-colors"
          >
            <InstagramIcon className="w-3.5 h-3.5" />
            <span>Follow Us on Instagram</span>
          </a>
        </div>
      </div>
    </section>
  );
}
