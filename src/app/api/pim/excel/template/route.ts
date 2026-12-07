import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { generateMasterExcelWorkbook } from "@/services/pim-excel.service";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode") === "sample" ? "sample" : "blank";
    const buffer = await generateMasterExcelWorkbook(mode);
    const fileName =
      mode === "sample"
        ? "toyque-pim-sample-template.xlsx"
        : "toyque-pim-blank-template.xlsx";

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
