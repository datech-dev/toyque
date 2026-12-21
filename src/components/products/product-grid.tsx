"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { formatCurrency } from "@/lib/utils";
import { Eye, Edit3, ShoppingBag, Layers, Trash2, Loader2, CheckSquare, Square } from "lucide-react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { DeleteProductButton } from "./DeleteProductButton";
import { bulkDeleteProductsAction } from "@/actions/product.actions";

export interface ProductWithDetails {
  id: string;
  name: string;
  slug: string;
  status?: string;
  targetAgeGroup?: string | null;
  material?: string | null;
  category: { id: string; name: string };
  images: { id: string; url?: string; imageUrl?: string; isPrimary: boolean }[];
  variants: {
    id: string;
    sku: string;
    variantName: string;
    sellingPrice: unknown;
    mrp?: unknown | null;
    availableQuantity: number;
  }[];
}

interface ProductGridProps {
  products: ProductWithDetails[];
  viewMode?: "grid" | "table";
  canEdit?: boolean;
}

export function ProductGrid({
  products,
  viewMode = "grid",
  canEdit = false,
}: ProductGridProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentQuery = searchParams.toString();
  const returnToUrl = currentQuery ? `/products?${currentQuery}` : "/products";
  const detailQuery = currentQuery ? `?returnTo=${encodeURIComponent(returnToUrl)}` : "";
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkOpen, setConfirmBulkOpen] = useState(false);
  const [isBulkPending, startBulkTransition] = useTransition();

  const visibleProductIds = products.map((p) => p.id);
  const selectedOnPage = selectedIds.filter((id) => visibleProductIds.includes(id));
  const allSelectedOnPage =
    products.length > 0 && selectedOnPage.length === products.length;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelectedOnPage) {
      setSelectedIds((prev) => prev.filter((id) => !visibleProductIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleProductIds])));
    }
  };

  const handleBulkDelete = () => {
    if (selectedOnPage.length === 0) return;
    startBulkTransition(async () => {
      const res = await bulkDeleteProductsAction(selectedOnPage);
      if (res.success) {
        toast.success(`Deleted ${res.count ?? selectedOnPage.length} product(s)`);
        setSelectedIds((prev) => prev.filter((id) => !selectedOnPage.includes(id)));
        setConfirmBulkOpen(false);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to delete selected products");
      }
    });
  };

  const bulkToolbar = canEdit && products.length > 0 && (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#EAE4DC] shadow-2xs mb-3">
      <div className="flex items-center gap-2.5 text-xs">
        <button
          type="button"
          onClick={toggleSelectAll}
          className="inline-flex items-center gap-1.5 font-medium text-[#202321] hover:text-[#B38B45] cursor-pointer"
        >
          {allSelectedOnPage ? (
            <CheckSquare className="w-4 h-4 text-[#202321]" />
          ) : (
            <Square className="w-4 h-4 text-[#888]" />
          )}
          <span>{allSelectedOnPage ? "Deselect All" : "Select All on Page"}</span>
        </button>
        {selectedOnPage.length > 0 && (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FAF4E7] text-[#B38B45] border border-[#EFE7D5]">
            {selectedOnPage.length} selected
          </span>
        )}
      </div>

      {selectedOnPage.length > 0 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="px-2.5 py-1 rounded-lg text-xs font-medium text-[#666] hover:text-[#202321] hover:bg-[#FAF8F5] cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setConfirmBulkOpen(true)}
            disabled={isBulkPending}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Selected ({selectedOnPage.length})</span>
          </button>
        </div>
      )}
    </div>
  );

  const bulkConfirmModal = confirmBulkOpen && (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl border border-[#EAE4DC] shadow-xl max-w-sm w-full p-5 space-y-4">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-[#202321]">
            Delete {selectedOnPage.length} Product{selectedOnPage.length === 1 ? "" : "s"}?
          </h3>
          <p className="text-xs text-[#666] leading-relaxed">
            Are you sure you want to delete the {selectedOnPage.length} selected product
            {selectedOnPage.length === 1 ? "" : "s"}? They will be removed from the storefront and active catalog.
          </p>
        </div>
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => setConfirmBulkOpen(false)}
            disabled={isBulkPending}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-[#EAE4DC] text-[#555] hover:bg-[#FAF8F5] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleBulkDelete}
            disabled={isBulkPending}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isBulkPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isBulkPending ? "Deleting..." : "Delete All Selected"}</span>
          </button>
        </div>
      </div>
    </div>
  );
  if (products.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#EAE4DC] p-10 text-center shadow-2xs">
        <div className="w-12 h-12 rounded-full bg-[#FAF4E7] text-[#B38B45] flex items-center justify-center mx-auto mb-3">
          <ShoppingBag className="w-6 h-6" />
        </div>
        <h4 className="text-sm font-semibold text-[#202321]">
          No products found in catalog
        </h4>
        <p className="text-xs text-[#777] mt-1 max-w-sm mx-auto">
          Try adjusting your search criteria, selecting a different category, or registering a new product.
        </p>
        <div className="mt-4">
          <Link
            href="/products"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "text-xs border-[#EAE4DC] hover:bg-[#FAF6EE] text-[#202321]",
            })}
          >
            Clear Filters
          </Link>
        </div>
      </div>
    );
  }

  // TABLE / LIST VIEW
  if (viewMode === "table") {
    return (
      <>
        {bulkToolbar}
        <div className="bg-white rounded-2xl border border-[#EAE4DC] shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#EAE4DC] bg-[#FAF8F5] text-[#555] font-medium">
                  {canEdit && (
                    <th className="py-2.5 pl-3 pr-1 w-8">
                      <input
                        type="checkbox"
                        checked={allSelectedOnPage}
                        onChange={toggleSelectAll}
                        aria-label="Select all products on page"
                        className="rounded border-[#D8CFBF] accent-[#202321] cursor-pointer"
                      />
                    </th>
                  )}
                  <th className="py-2.5 px-3">Product</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Age / Material</th>
                <th className="py-2.5 px-3">Variants &amp; SKU</th>
                <th className="py-2.5 px-3">Price</th>
                <th className="py-2.5 px-3">Stock Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE4DC]/60">
              {products.map((product) => {
                const primaryImage =
                  product.images.find((img) => img.isPrimary) || product.images[0];
                const imageUrl = primaryImage?.imageUrl || primaryImage?.url;
                const minPrice =
                  product.variants.length > 0
                    ? Math.min(...product.variants.map((v) => Number(v.sellingPrice)))
                    : 0;
                const totalStock = product.variants.reduce(
                  (acc, v) => acc + (v.availableQuantity || 0),
                  0
                );
                const firstSku = product.variants[0]?.sku;

                const isSelected = selectedOnPage.includes(product.id);

                return (
                  <tr
                    key={product.id}
                    className={`hover:bg-[#FAF6EE]/50 transition-colors ${isSelected ? "bg-[#FAF4E7]/60" : ""}`}
                  >
                    {canEdit && (
                      <td className="py-2.5 pl-3 pr-1">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(product.id)}
                          aria-label={`Select ${product.name}`}
                          className="rounded border-[#D8CFBF] accent-[#202321] cursor-pointer"
                        />
                      </td>
                    )}
                    {/* Product Cell */}
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5">
                        <div className="relative w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#EAE4DC] overflow-hidden shrink-0 flex items-center justify-center">
                          {imageUrl && imageUrl.trim() !== "" ? (
                            <Image
                              src={imageUrl}
                              alt={product.name}
                              fill
                              className="object-contain p-1"
                              sizes="40px"
                            />
                          ) : (
                            <ShoppingBag className="w-4 h-4 text-[#BBB]" />
                          )}
                        </div>
                        <div className="min-w-0 max-w-[240px]">
                          <Link
                            href={`/products/${product.id}${detailQuery}`}
                            className="font-semibold text-xs text-[#202321] hover:text-[#B38B45] truncate block transition-colors"
                            title={product.name}
                          >
                            {product.name}
                          </Link>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-[#888] font-mono truncate block">
                              ID: {product.id.slice(-6).toUpperCase()}
                            </span>
                            {product.status && product.status !== "ACTIVE" && (
                              <span
                                className={`inline-block text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                  product.status === "DRAFT"
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : product.status === "PENDING_APPROVAL"
                                      ? "bg-blue-50 text-blue-700 border-blue-200"
                                      : "bg-stone-100 text-stone-600 border-stone-200"
                                }`}
                              >
                                {product.status.replace(/_/g, " ")}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-2.5 px-3">
                      <span className="inline-block text-[11px] font-medium text-[#B38B45] bg-[#FAF4E7] border border-[#EFE7D5] px-2 py-0.5 rounded-md whitespace-nowrap">
                        {product.category.name}
                      </span>
                    </td>

                    {/* Age / Material */}
                    <td className="py-2.5 px-3 text-[#666]">
                      <div className="flex flex-col gap-0.5">
                        {product.targetAgeGroup && (
                          <span className="text-[11px] font-medium text-[#444]">
                            {product.targetAgeGroup}
                          </span>
                        )}
                        {product.material && (
                          <span className="text-[10px] text-[#888] truncate max-w-[120px]">
                            {product.material}
                          </span>
                        )}
                        {!product.targetAgeGroup && !product.material && (
                          <span className="text-[11px] text-[#AAA]">—</span>
                        )}
                      </div>
                    </td>

                    {/* Variants & SKU */}
                    <td className="py-2.5 px-3">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[11px] text-[#444] font-medium flex items-center gap-1">
                          <Layers className="w-3 h-3 text-[#888]" />
                          {product.variants.length} variant{product.variants.length === 1 ? "" : "s"}
                        </span>
                        {firstSku && (
                          <span className="text-[10px] font-mono text-[#888]">
                            {firstSku}
                            {product.variants.length > 1 ? ` (+${product.variants.length - 1})` : ""}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Price */}
                    <td className="py-2.5 px-3">
                      <div className="font-mono text-xs font-bold text-[#202321]">
                        {formatCurrency(minPrice)}
                        {product.variants.length > 1 && (
                          <span className="text-[10px] font-normal text-[#777] ml-0.5">
                            +
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Stock Status */}
                    <td className="py-2.5 px-3">
                      {totalStock === 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          Out of stock
                        </span>
                      ) : totalStock <= 5 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          Low: {totalStock}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {totalStock} in stock
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/products/${product.id}${detailQuery}`}
                          className="p-1.5 text-[#555] hover:text-[#202321] hover:bg-[#FAF4E7] rounded-md transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        {canEdit && (
                          <>
                            <Link
                              href={`/products/${product.id}/edit${detailQuery}`}
                              className="p-1.5 text-[#555] hover:text-[#B38B45] hover:bg-[#FAF4E7] rounded-md transition-colors"
                              title="Edit Product"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </Link>
                            <DeleteProductButton
                              productId={product.id}
                              productName={product.name}
                              variant="icon"
                            />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {bulkConfirmModal}
      </>
    );
  }

  // GRID VIEW (Compact 220–260px cards on desktop, 2-column on mobile)
  return (
    <>
      {bulkToolbar}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4">
      {products.map((product) => {
        const primaryImage =
          product.images.find((img) => img.isPrimary) || product.images[0];
        const imageUrl = primaryImage?.imageUrl || primaryImage?.url;
        const minPrice =
          product.variants.length > 0
            ? Math.min(...product.variants.map((v) => Number(v.sellingPrice)))
            : 0;
        const totalStock = product.variants.reduce(
          (acc, v) => acc + (v.availableQuantity || 0),
          0
        );

        const isSelected = selectedOnPage.includes(product.id);

        return (
          <div
            key={product.id}
            className={`group bg-white rounded-xl sm:rounded-2xl border hover:shadow-sm transition-all duration-200 overflow-hidden flex flex-col justify-between ${
              isSelected
                ? "border-[#202321] ring-1 ring-[#202321]/30"
                : "border-[#EAE4DC] hover:border-[#D8CFBF]"
            }`}
          >
            <div>
              {/* Product Image Area (~175px height, object-contain to preserve full image) */}
              <div className="relative h-[175px] w-full bg-[#FAF8F5] overflow-hidden flex items-center justify-center p-2 rounded-t-xl sm:rounded-t-2xl">
                {canEdit && (
                  <label
                    className="absolute top-2 left-2 z-10 flex items-center justify-center w-6 h-6 rounded-md bg-white/90 border border-[#EAE4DC] shadow-2xs cursor-pointer hover:bg-white"
                    title={`Select ${product.name}`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(product.id)}
                      aria-label={`Select ${product.name}`}
                      className="rounded border-[#D8CFBF] accent-[#202321] cursor-pointer"
                    />
                  </label>
                )}
                {imageUrl && imageUrl.trim() !== "" ? (
                  <Image
                    src={imageUrl}
                    alt={product.name}
                    fill
                    className="object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#CCC]">
                    <ShoppingBag className="w-8 h-8 opacity-40" />
                  </div>
                )}

                {/* Single Compact Stock Badge Top-Right */}
                <div className="absolute top-2 right-2 pointer-events-none flex flex-col items-end gap-1">
                  {product.status && product.status !== "ACTIVE" && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider shadow-2xs ${
                        product.status === "DRAFT"
                          ? "bg-amber-500 text-white"
                          : product.status === "PENDING_APPROVAL"
                            ? "bg-blue-600 text-white"
                            : "bg-stone-600 text-white"
                      }`}
                    >
                      {product.status.replace(/_/g, " ")}
                    </span>
                  )}
                  {totalStock === 0 ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-600 text-white shadow-2xs">
                      Out of stock
                    </span>
                  ) : totalStock <= 5 ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-600 text-white shadow-2xs">
                      Low: {totalStock}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-600 text-white shadow-2xs">
                      {totalStock} in stock
                    </span>
                  )}
                </div>
              </div>

              {/* Product Details Area (Below Image) */}
              <div className="p-3 space-y-1.5 flex flex-col justify-between">
                {/* Category & Age Row */}
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B38B45] truncate">
                    {product.category.name}
                  </span>
                  {product.targetAgeGroup && (
                    <span className="text-[10px] text-[#666] bg-[#F5F2EB] px-1.5 py-0.2 rounded font-medium shrink-0">
                      {product.targetAgeGroup}
                    </span>
                  )}
                </div>

                {/* Product Name (Max 2 lines) */}
                <Link
                  href={`/products/${product.id}${detailQuery}`}
                  className="font-semibold text-xs text-[#202321] group-hover:text-[#B38B45] transition-colors line-clamp-2 min-h-[2.25rem] leading-tight"
                  title={product.name}
                >
                  {product.name}
                </Link>

                {/* Variants & Price */}
                <div className="pt-1 flex items-baseline justify-between gap-1">
                  <div className="text-sm font-bold font-mono text-[#202321]">
                    {formatCurrency(minPrice)}
                    {product.variants.length > 1 && (
                      <span className="text-[10px] font-normal text-[#777] ml-1">
                        onwards
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#777] flex items-center gap-0.5 shrink-0">
                    <Layers className="w-3 h-3 text-[#999]" />
                    {product.variants.length} {product.variants.length === 1 ? "var" : "vars"}
                  </span>
                </div>
              </div>
            </div>

            {/* Compact Action Row for View and Edit */}
            <div className="p-2 px-2.5 border-t border-[#EAE4DC]/80 bg-[#FCFAF6] flex items-center gap-1.5">
              <Link
                href={`/products/${product.id}${detailQuery}`}
                className="flex-1 inline-flex items-center justify-center gap-1 h-7 rounded-lg text-xs font-medium text-[#202321] hover:bg-[#FAF4E7] border border-transparent hover:border-[#EAE4DC] transition-colors"
              >
                <Eye className="w-3.5 h-3.5 text-[#555]" />
                <span>View</span>
              </Link>
              {canEdit && (
                <>
                  <Link
                    href={`/products/${product.id}/edit${detailQuery}`}
                    className="flex-1 inline-flex items-center justify-center gap-1 h-7 rounded-lg text-xs font-medium text-[#202321] hover:bg-[#FAF4E7] border border-transparent hover:border-[#EAE4DC] transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#B38B45]" />
                    <span>Edit</span>
                  </Link>
                  <DeleteProductButton
                    productId={product.id}
                    productName={product.name}
                    variant="card"
                  />
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
    {bulkConfirmModal}
    </>
  );
}
