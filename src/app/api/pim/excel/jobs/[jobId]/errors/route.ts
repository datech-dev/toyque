import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { generateErrorReportWorkbook } from "@/services/pim-excel.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  try {
    await requireAdmin();
    const { jobId } = await context.params;
    const errors = await prisma.pimImportRowError.findMany({
      where: { jobId },
      orderBy: [{ sheetName: "asc" }, { rowNumber: "asc" }],
    });
    const buffer = await generateErrorReportWorkbook(errors);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="toyque-import-errors-${jobId}.xlsx"`,
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to export error report" },
      { status: 400 }
    );
  }
}
