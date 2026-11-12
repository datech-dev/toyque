import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "./product-card";

interface ProductGridSectionProps {
  title?: string;
  subtitle?: string;
  products: any[];
  viewAllLink?: string;
}

export function ProductGridSection({
  title = "New Arrivals",
  subtitle = "Handcrafted silhouettes reflecting heritage silk and contemporary grace",
  products,
  viewAllLink = "/shop?sort=newest",
}: ProductGridSectionProps) {
  if (!products || products.length === 0) return null;

  return (
    <section className="py-20 bg-[#F5F0E8] border-b border-[#927B6B]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
          <div>
            <span className="text-xs uppercase tracking-[0.3em] text-[#806C59] font-medium font-sans block mb-2">
              The Curated Edit
            </span>
            <h2 className="font-heading text-3xl sm:text-4xl font-normal text-[#352A24] tracking-tight">
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-[#806C59] font-light mt-1 max-w-xl">
              {subtitle}
            </p>
          </div>

          <Link
            href={viewAllLink}
            className="group inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest uppercase text-[#352A24] hover:text-[#713D45] transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Responsive Grid: Desktop 4 cols, Tablet 3 cols, Mobile 2 cols */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}

