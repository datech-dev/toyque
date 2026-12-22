import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { AuthenticationError, AuthorizationError } from "@/lib/errors";
import {
  MAX_BULK_EXCEL_BYTES,
  parseBulkExcelBuffer,
  previewBulkImportPlan,
  commitBulkImportRows,
} from "@/services/bulk-excel.service";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
  } catch (err: unknown) {
    if (err instanceof AuthenticationError) {
      return NextResponse.json({ success: false, error: err.message }, { status: 401 });
    }
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ success: false, error: err.message }, { status: 403 });
    }
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const mode = (formData.get("mode") as string | null) === "commit" ? "commit" : "preview";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: "Please upload an Excel (.xlsx) file." },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      return NextResponse.json(
        { success: false, error: "Only .xlsx Excel files are supported." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BULK_EXCEL_BYTES) {
      return NextResponse.json(
        { success: false, error: "File exceeds the 10 MB maximum limit." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parseBulkExcelBuffer(buffer);

    if (mode === "preview") {
      const plan = await previewBulkImportPlan(parsed.validRows);
      return NextResponse.json({
        success: true,
        mode: "preview",
        totalRows: parsed.totalRows,
        validCount: parsed.validRows.length,
        toCreate: plan.toCreate,
        toUpdate: plan.toUpdate,
        errors: parsed.errors,
        sampleRows: parsed.validRows.slice(0, 10).map((r) => ({
          rowNumber: r.rowNumber,
          code: r.code,
          name: r.name,
          category: r.category,
          bulkPrice: r.bulkPrice.toFixed(2),
          moq: r.moq,
          action: r.code && plan.existingCodes.has(r.code) ? "UPDATE" : "CREATE",
        })),
      });
    }

    const result = await commitBulkImportRows(parsed.validRows);
    revalidatePath("/bulk-catalog");
    revalidatePath("/bulk");

    return NextResponse.json({
      success: true,
      mode: "commit",
      totalRows: parsed.totalRows,
      createdCount: result.createdCount,
      updatedCount: result.updatedCount,
      failedCount: result.failedCount + parsed.errors.length,
      errors: [...parsed.errors, ...result.rowErrors],
    });
  } catch (err: unknown) {
    console.error("Bulk Excel import error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to process Excel file.",
      },
      { status: 400 }
    );
  }
}
