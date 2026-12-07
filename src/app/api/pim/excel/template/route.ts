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
    const mode = searchParams.get("mode") === "sample" ? "sample" : "blank";
    const format = searchParams.get("format") === "enterprise" ? "enterprise" : "simple";

    const buffer =
      format === "enterprise"
        ? await generateMasterExcelWorkbook(mode)
        : await generateSimpleExcelWorkbook(mode);

    const fileName =
      format === "enterprise"
        ? `toyque-enterprise-${mode}-template.xlsx`
        : `toyque-quick-${mode}-template.xlsx`;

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
