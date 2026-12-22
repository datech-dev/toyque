import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { AuthenticationError, AuthorizationError } from "@/lib/errors";
import { generateBulkTemplateWorkbook } from "@/services/bulk-excel.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
  } catch (err: unknown) {
    if (err instanceof AuthenticationError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const buffer = await generateBulkTemplateWorkbook();
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="bulk-catalog-template.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Failed to generate bulk catalog template:", err);
    return NextResponse.json(
      { error: "Failed to generate Excel template." },
      { status: 500 }
    );
  }
}
