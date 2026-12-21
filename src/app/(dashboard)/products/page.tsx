import Link from "next/link";
import { auth } from "@/lib/auth";
import { PERMISSIONS, hasPermission, PermissionCode } from "@/lib/permissions";
import { PimProductStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getProducts, getCategories } from "@/services/product.service";
import { ProductGrid, ProductWithDetails } from "@/components/products/product-grid";
import { ProductCatalogToolbar } from "@/components/products/product-catalog-toolbar";
import { Plus, ChevronLeft, ChevronRight, Package } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

interface ProductsPageProps {
  searchParams: Promise<{
    search?: string;
    categoryId?: string;
    targetAgeGroup?: string;
    status?: "all" | "ACTIVE" | "DRAFT" | "PENDING_APPROVAL" | "INACTIVE" | "ARCHIVED";
    stockStatus?: "all" | "in_stock" | "low_stock" | "out_of_stock";
    sortBy?: "name" | "createdAt";
    sortOrder?: "asc" | "desc";
    view?: "grid" | "table";
    page?: string;
    pageSize?: string;
  }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const session = await auth();
  const userRole = (session?.user as { role?: UserRole })?.role || "STAFF";
  const userPerms = (session?.user as { permissions?: PermissionCode[] })?.permissions;

  const canEdit = hasPermission(userRole, PERMISSIONS.PRODUCTS_EDIT, userPerms);
  const canCreate = hasPermission(userRole, PERMISSIONS.PRODUCTS_CREATE, userPerms);

  const params = await searchParams;

  const page = params.page ? parseInt(params.page, 10) : 1;
  const pageSize = params.pageSize ? parseInt(params.pageSize, 10) : 24;
  const viewMode = params.view === "table" ? "table" : "grid";

  const [data, categories, totalCatalogCount] = await Promise.all([
    getProducts({
      search: params.search,
      categoryId: params.categoryId,
      targetAgeGroup: params.targetAgeGroup,
      status: params.status || "all",
      stockStatus: params.stockStatus || "all",
      includeNonActive: true,
      sortBy: params.sortBy || "createdAt",
      sortOrder: params.sortOrder || "desc",
      page,
      pageSize,
    }),
    getCategories(),
    prisma.product.count({
      where: {
        deletedAt: null,
        status: { not: PimProductStatus.ARCHIVED },
      },
    }),
  ]);

  // Helper to construct pagination URLs while preserving current filters
  const buildPageUrl = (targetPage: number) => {
    const q = new URLSearchParams();
    if (params.search) q.set("search", params.search);
    if (params.categoryId) q.set("categoryId", params.categoryId);
    if (params.targetAgeGroup) q.set("targetAgeGroup", params.targetAgeGroup);
    if (params.status && params.status !== "all") q.set("status", params.status);
    if (params.stockStatus && params.stockStatus !== "all") q.set("stockStatus", params.stockStatus);
    if (params.sortBy) q.set("sortBy", params.sortBy);
    if (params.sortOrder) q.set("sortOrder", params.sortOrder);
    if (params.view && params.view !== "grid") q.set("view", params.view);
    q.set("page", targetPage.toString());
    return `/products?${q.toString()}`;
  };

  const selectedCategory = categories.find((c) => c.id === params.categoryId);

  return (
    <div className="w-full min-w-0 flex-1 flex flex-col p-3 sm:p-4 lg:p-5 space-y-3.5">
      {/* Header: Title, Subtitle, Add Product Button (Always within screen bounds) */}
      <div className="flex flex-row items-center justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#202321] font-heading truncate">
            Product Catalog
          </h1>
          <p className="text-xs text-[#777] mt-0.5 truncate">
            Manage retail finished goods, variants, pricing, and live inventory levels
          </p>
        </div>

        {canCreate && (
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/products/categories"
              className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border border-[#EAE4DC] bg-white text-[#202321] hover:bg-[#FAF8F5] transition-colors"
            >
              Category Schemas
            </Link>
            <Link
              href="/products/import-export"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border border-[#EAE4DC] bg-white text-[#202321] hover:bg-[#FAF8F5] transition-colors"
            >
              Bulk Excel
            </Link>
            <Link
              href="/products/new"
              className="shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold bg-[#202321] text-white hover:bg-[#333] shadow-2xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add Product</span>
              <span className="sm:hidden">Add</span>
            </Link>
          </div>
        )}
      </div>

      {/* Browsing Controls Toolbar: Search, Stock, Sort, View Toggle, Category Carousel */}
      <ProductCatalogToolbar
        categories={categories}
        totalProductCount={totalCatalogCount}
        currentView={viewMode}
      />

      {/* Count & Active Filter Indicator */}
      <div className="flex items-center justify-between text-xs text-[#666] px-0.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-[#202321]">
            {data.pagination.totalCount === 0 ? (
              "No products match your filters"
            ) : (
              <>
                Showing {(page - 1) * pageSize + 1}–
                {Math.min(page * pageSize, data.pagination.totalCount)} of{" "}
                <strong className="text-[#202321] font-semibold">
                  {data.pagination.totalCount}
                </strong>{" "}
                {data.pagination.totalCount === 1 ? "product" : "products"}
              </>
            )}
          </span>

          {selectedCategory && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#FAF4E7] text-[#B38B45] border border-[#EFE7D5]">
              Category: {selectedCategory.name}
            </span>
          )}

          {params.stockStatus && params.stockStatus !== "all" && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#FAF4E7] text-[#B38B45] border border-[#EFE7D5]">
              Stock: {params.stockStatus.replace("_", " ")}
            </span>
          )}
        </div>

        <span className="hidden sm:inline text-[11px] text-[#888]">
          Page {page} of {Math.max(1, data.pagination.totalPages)}
        </span>
      </div>

      {/* Product Display: Grid or Table */}
      <div className="min-w-0 flex-1">
        <ProductGrid
          products={data.products as unknown as ProductWithDetails[]}
          viewMode={viewMode}
          canEdit={canEdit}
        />
      </div>

      {/* Pagination Controls */}
      {data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#666] pt-3 pb-2 border-t border-[#EAE4DC]/60 min-w-0">
          <span>
            Page {page} of {data.pagination.totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            {page > 1 ? (
              <Link
                href={buildPageUrl(page - 1)}
                className="inline-flex items-center gap-1 h-8 px-3 rounded-lg text-xs font-medium border border-[#EAE4DC] bg-white hover:bg-[#FAF6EE] text-[#202321] transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 h-8 px-3 rounded-lg text-xs font-medium border border-[#EAE4DC]/50 bg-white/50 text-[#AAA] cursor-not-allowed">
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </span>
            )}

            {page < data.pagination.totalPages ? (
              <Link
                href={buildPageUrl(page + 1)}
                className="inline-flex items-center gap-1 h-8 px-3 rounded-lg text-xs font-medium border border-[#EAE4DC] bg-white hover:bg-[#FAF6EE] text-[#202321] transition-colors"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 h-8 px-3 rounded-lg text-xs font-medium border border-[#EAE4DC]/50 bg-white/50 text-[#AAA] cursor-not-allowed">
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
