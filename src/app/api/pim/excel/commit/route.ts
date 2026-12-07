import { NextRequest, NextResponse } from "next/server";
import { PimImportMode } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { commitPimImportJob } from "@/services/pim-import.service";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAdmin();
    const body = await req.json();
    const jobId = String(body.jobId || "").trim();
    const importMode = (body.importMode || "UPSERT_SAFE") as PimImportMode;
    const requireAllValid = Boolean(body.requireAllValid);

    if (!jobId) {
      return NextResponse.json({ error: "jobId is required." }, { status: 400 });
    }

    const result = await commitPimImportJob({
      jobId,
      importMode,
      requireAllValid,
      actorId: user.id,
    });

    return NextResponse.json({ job: result });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to commit import." },
      { status: 400 }
    );
  }
}
