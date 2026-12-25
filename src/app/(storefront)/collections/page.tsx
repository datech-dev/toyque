import Link from "next/link";
import Image from "next/image";
import { getStorefrontCategories } from "@/services/storefront.service";
import { ArrowUpRight } from "lucide-react";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Toy Categories & Kids' Collections India",
  description:
    "Browse curated collections of wooden toys, Montessori & sensory puzzles, STEM kits, hair accessories, jewellery, and gift sets in India.",
  path: "/collections",
});

export default async function CollectionsPage() {
  const categories = await getStorefrontCategories();

  return (
    <div className="bg-[#FDFBF7] min-h-screen py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs uppercase tracking-[0.3em] text-[#9A6B00] font-medium font-sans block mb-2">
            Explore Categories
          </span>
          <h1 className="font-heading text-4xl sm:text-5xl font-normal text-[#1F2421] tracking-tight">
            Curated Collections
          </h1>
          <div className="w-12 h-px bg-[#D4AF37] mx-auto mt-4 mb-4" />
          <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed">
            Every piece in the Toyque collection is carefully crafted with safe materials, gentle touches, and imaginative delight.
          </p>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="group relative h-[480px] rounded-xl overflow-hidden bg-stone-100 block shadow-sm hover:shadow-xl transition-all duration-500 border border-border/40"
            >
              <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105">
                <Image
                  src={cat.image}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover object-center"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-8 text-white flex flex-col justify-end">
                <span className="text-[10px] uppercase tracking-[0.25em] text-[#D4AF37] mb-1 font-sans">
                  Edition 0{idx + 1} • {cat.productCount} Items
                </span>
                <h3 className="font-heading text-2xl sm:text-3xl font-medium tracking-wide">
                  {cat.name}
                </h3>
                {cat.description && (
                  <p className="text-xs text-stone-200 mt-2 line-clamp-2 font-light">
                    {cat.description}
                  </p>
                )}
                <div className="mt-4 flex items-center text-xs font-semibold text-[#D4AF37] group-hover:text-white transition-colors">
                  <span>Explore Collection</span>
                  <ArrowUpRight className="w-4 h-4 ml-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
