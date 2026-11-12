import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  productCount: number;
  coverImage: string;
}

interface CollectionGridProps {
  categories: CategoryItem[];
}

export function CollectionGrid({ categories }: CollectionGridProps) {
  if (!categories || categories.length === 0) return null;

  return (
    <section className="py-20 bg-[#F5F0E8] border-b border-[#927B6B]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Heading */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-2">
            Curated Silhouettes
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-normal text-[#352A24] tracking-tight">
            Shop by Collection
          </h2>
          <div className="w-12 h-px bg-[#713D45] mx-auto mt-4" />
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {categories.slice(0, 3).map((category, index) => (
            <Link
              key={category.id}
              href={`/shop?category=${category.slug}`}
              className="group relative h-[480px] sm:h-[540px] overflow-hidden bg-[#E9DFD1] block shadow-sm hover:shadow-xl transition-shadow duration-500"
            >
              {/* Full Bleed Image with Zoom Transition */}
              <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105">
                <Image
                  src={category.coverImage}
                  alt={category.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover object-center"
                />
              </div>

              {/* Gradient Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#352A24]/90 via-[#352A24]/30 to-transparent transition-opacity group-hover:opacity-95" />

              {/* Bottom Editorial Content */}
              <div className="absolute inset-x-0 bottom-0 p-8 text-white flex flex-col justify-end">
                <span className="text-[10px] uppercase tracking-[0.25em] text-[#E9DFD1] mb-1 font-sans">
                  Collection 0{index + 1} • {category.productCount} Creations
                </span>
                <h3 className="font-heading text-2xl sm:text-3xl font-medium tracking-wide">
                  {category.name}
                </h3>
                {category.description && (
                  <p className="text-xs text-[#E9DFD1]/80 mt-2 line-clamp-2 font-light">
                    {category.description}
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
    </section>
  );
}

