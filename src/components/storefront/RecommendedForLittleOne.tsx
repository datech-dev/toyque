"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, Baby, ArrowRight, Loader2 } from "lucide-react";
import { ProductCard } from "@/components/storefront/product-card";
import type { ChildRecommendationsResult } from "@/services/recommendation.service";

interface ChildOption {
  id: string;
  childName: string | null;
  ageFormatted: string;
  ageSegmentLabel: string;
}

interface RecommendedForLittleOneProps {
  childrenList: ChildOption[];
  initialData: ChildRecommendationsResult | null;
  onAddChildClick?: () => void;
}

export function RecommendedForLittleOne({
  childrenList,
  initialData,
  onAddChildClick,
}: RecommendedForLittleOneProps) {
  const [selectedChildId, setSelectedChildId] = useState<string>(
    initialData?.child.id || childrenList[0]?.id || ""
  );
  const [data, setData] = useState<ChildRecommendationsResult | null>(initialData);
  const [loading, setLoading] = useState(false);

  const handleSelectChild = (childId: string) => {
    setSelectedChildId(childId);
    if (data && data.child.id === childId) return;

    setLoading(true);
    fetch(
      `/api/customers/children/recommendations?childId=${encodeURIComponent(
        childId
      )}&limit=8`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!json?.success) return;
        setData(json.data);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  };

  if (childrenList.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E5F0] p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#FFC93C]/25 text-[#1E2251] flex items-center justify-center shrink-0">
            <Sparkles className="w-6 h-6 text-[#F5B400]" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#1E2251]">
              Recommended for Your Little One
            </h2>
            <p className="text-xs text-[#4A4F78] mt-1 max-w-lg leading-relaxed">
              Add your child&apos;s optional profile in <strong>My Little Ones</strong> to
              discover age-appropriate toys matched to their play stage and interests.
            </p>
          </div>
        </div>

        {onAddChildClick ? (
          <button
            type="button"
            onClick={onAddChildClick}
            className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#1E2251] bg-[#FFC93C] hover:bg-[#F5B400] rounded-xl transition-colors shadow-xs cursor-pointer"
          >
            <Baby className="w-4 h-4" />
            <span>Add Child Profile</span>
          </button>
        ) : (
          <Link
            href="/account?tab=children"
            className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#1E2251] bg-[#FFC93C] hover:bg-[#F5B400] rounded-xl transition-colors shadow-xs"
          >
            <Baby className="w-4 h-4" />
            <span>Add Child Profile</span>
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-[#E2E5F0] p-6 sm:p-8 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E5F0] pb-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#1E2251] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#F5B400]" />
            <span>Recommended for Your Little One</span>
          </h2>
          {data && (
            <p className="text-xs text-[#4A4F78] mt-0.5">
              Curated for{" "}
              <strong className="text-[#1E2251]">
                {data.child.childName || "your little one"}
              </strong>{" "}
              ({data.child.ageFormatted} · {data.child.ageSegment.label})
              {data.child.interestCategoryNames.length > 0 &&
                ` matching ${data.child.interestCategoryNames.slice(0, 3).join(", ")}`}
            </p>
          )}
        </div>

        <Link
          href="/shop"
          className="text-xs font-bold text-[#1E2251] hover:underline inline-flex items-center gap-1"
        >
          <span>View all toys</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Multi-child profile switcher */}
      {childrenList.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {childrenList.map((child) => {
            const isSelected = selectedChildId === child.id;
            return (
              <button
                key={child.id}
                type="button"
                onClick={() => handleSelectChild(child.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#1E2251] text-white border-[#1E2251]"
                    : "bg-[#EDF3FF]/60 text-[#1E2251] border-[#E2E5F0] hover:border-[#1E2251]"
                }`}
              >
                <Baby className="w-3.5 h-3.5" />
                <span>{child.childName || "Little Explorer"}</span>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                    isSelected
                      ? "bg-[#FFC93C] text-[#1E2251]"
                      : "bg-white text-[#4A4F78]"
                  }`}
                >
                  {child.ageSegmentLabel}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#4A4F78]">
          <Loader2 className="w-4 h-4 animate-spin text-[#1E2251]" />
          <span>Finding age-appropriate toys...</span>
        </div>
      ) : data && data.products.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {data.products.map((product) => (
            <ProductCard
              key={product.id}
              product={{
                id: product.id,
                sku: product.sku,
                name: product.name,
                price: product.price,
                salePrice: product.salePrice,
                availableQuantity: product.availableQuantity,
                category: product.category,
                targetAgeGroup: product.targetAgeGroup,
                primaryImage: product.primaryImage,
                secondaryImage: product.secondaryImage,
              }}
            />
          ))}
        </div>
      ) : (
        <p className="text-xs text-[#4A4F78] py-8 text-center">
          No in-stock recommendations found right now. Explore our full toy catalogue!
        </p>
      )}
    </div>
  );
}
