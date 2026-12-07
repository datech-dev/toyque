import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { PimExcelWorkbench } from "@/components/products/pim-excel-workbench";

export const dynamic = "force-dynamic";

export default async function PimImportExportPage() {
  await requireAdmin();
  const recentJobs = await prisma.pimImportJob.findMany({
    orderBy: { createdAt: "desc" },
    take: 15,
    select: {
      id: true,
      fileName: true,
      importMode: true,
      status: true,
      totalRows: true,
      validRows: true,
      errorRows: true,
      createdCount: true,
      updatedCount: true,
      skippedCount: true,
      failedCount: true,
      createdAt: true,
    },
  });

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      <PimExcelWorkbench recentJobs={recentJobs} />
    </div>
  );
}
