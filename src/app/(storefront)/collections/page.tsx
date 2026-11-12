import Link from "next/link";
import Image from "next/image";
import { getStorefrontCollections, getStorefrontCategories } from "@/services/storefront.service";
import { ArrowUpRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  const [collections, categories] = await Promise.all([
    getStorefrontCollections(),
    getStorefrontCategories(),
  ]);

  return (
    <div className="bg-[#F5F0E8] min-h-screen py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-2">
            Atelier Archives
          </span>
          <h1 className="font-heading text-4xl sm:text-5xl font-normal text-[#352A24] tracking-tight">
            Curated Collections
          </h1>
          <div className="w-12 h-px bg-[#713D45] mx-auto mt-4 mb-4" />
          <p className="text-xs sm:text-sm text-[#806C59] font-light leading-relaxed">
            Each AAZHI collection is conceived as an editorial narrative exploring rare Indian textile weaves, intricate bridal embroideries, and sculptural forms.
          </p>
        </div>

        {/* Categories / Collections Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="group relative h-[480px] rounded overflow-hidden bg-[#E9DFD1] block shadow-md hover:shadow-2xl transition-all duration-500"
            >
              <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105">
                <Image
                  src={cat.coverImage}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover object-center"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#352A24]/90 via-[#352A24]/30 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-8 text-white flex flex-col justify-end">
                <span className="text-[10px] uppercase tracking-[0.25em] text-[#E9DFD1] mb-1 font-sans">
                  Edition 0{idx + 1} • {cat.productCount} Creations
                </span>
                <h3 className="font-heading text-2xl sm:text-3xl font-medium tracking-wide">
                  {cat.name}
                </h3>
                {cat.description && (
                  <p className="text-xs text-[#E9DFD1]/80 mt-2 line-clamp-2 font-light">
                    {cat.description}
                  </p>
                )}
                <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-[#E9DFD1] group-hover:text-white group-hover:translate-x-1 transition-all">
                  <span>Explore Collection</span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

