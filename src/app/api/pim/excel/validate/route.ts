import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { validateAndStagePimExcel } from "@/services/pim-import.service";

const MAX_EXCEL_SIZE = 15 * 1024 * 1024; // 15MB

export async function POST(req: NextRequest) {
  try {
    const user = await requireAdmin();
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "Please upload an .xlsx file." }, { status: 400 });
    }
    if (file.size > MAX_EXCEL_SIZE) {
      return NextResponse.json(
        { error: "File exceeds 15MB maximum limit." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const job = await validateAndStagePimExcel({
      buffer,
      fileName: file.name,
      uploadedById: user.id,
    });

    return NextResponse.json({
      jobId: job.id,
      status: job.status,
      totalRows: job.totalRows,
      validRows: job.validRows,
      warningRows: job.warningRows,
      errorRows: job.errorRows,
      errors: job.errors,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Excel validation failed." },
      { status: 400 }
    );
  }
}
