import { Metadata } from "next";
import { getVariantsForBarcodeLabels } from "@/services/barcode.service";
import { BarcodeLabelsManager } from "@/components/barcode/barcode-labels-manager";

export const metadata: Metadata = {
  title: "Barcode Labels | Ruha Aura",
  description: "Select products, choose quantities, and print Code 128 barcode labels for Ruha Aura retail inventory.",
};

export const dynamic = "force-dynamic";

interface BarcodeLabelsPageProps {
  searchParams: Promise<{
    search?: string;
    categoryId?: string;
  }>;
}

export default async function BarcodeLabelsPage({ searchParams }: BarcodeLabelsPageProps) {
  const params = await searchParams;

  const { variants, total, totalProducts, categories } = await getVariantsForBarcodeLabels({
    search: params.search,
    categoryId: params.categoryId,
    page: 1,
    pageSize: 500, // Fetch all active variants to allow seamless multi-page selection and instant filtering
  });

  return (
    <div className="w-full min-w-0 flex-1 flex flex-col p-3 sm:p-4 lg:p-5 space-y-3">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 min-w-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#202321] font-heading">
            Barcode Labels
          </h1>
          <p className="text-xs text-[#777] mt-0.5">
            Select products, choose quantities, and print labels.
          </p>
        </div>
      </div>

      {/* Main Barcode Labels Manager Component */}
      <BarcodeLabelsManager
        initialVariants={variants}
        categories={categories}
        totalCount={total}
        totalProducts={totalProducts}
      />
    </div>
  );
}
