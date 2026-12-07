import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  generateMasterExcelWorkbook,
  generateSimpleExcelWorkbook,
} from "@/services/pim-excel.service";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const categoryId = searchParams.get("categoryId") || undefined;
    const status = searchParams.get("status") || undefined;
    const format = searchParams.get("format") === "enterprise" ? "enterprise" : "simple";

    const buffer =
      format === "enterprise"
        ? await generateMasterExcelWorkbook("export", { categoryId, status })
        : await generateSimpleExcelWorkbook("export", { categoryId, status });

    const fileName =
      format === "enterprise"
        ? "toyque-enterprise-catalog-export.xlsx"
        : "toyque-catalog-export.xlsx";

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unauthorized" },
      { status: 401 }
    );
  }
}
