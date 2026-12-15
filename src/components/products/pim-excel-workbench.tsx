"use client";

import { useState } from "react";
import { PimImportMode } from "@prisma/client";
import {
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
  Play,
} from "lucide-react";
import { toast } from "sonner";

interface ImportJobSummary {
  id: string;
  fileName: string;
  importMode: string;
  status: string;
  totalRows: number;
  validRows: number;
  errorRows: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  failedCount: number;
  createdAt: string | Date;
}

export function PimExcelWorkbench({
  recentJobs,
}: {
  recentJobs: ImportJobSummary[];
}) {
  const [file, setFile] = useState<File | null>(null);
  const [validating, setValidating] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [importMode, setImportMode] = useState<PimImportMode>("UPSERT_SAFE");
  const [requireAllValid, setRequireAllValid] = useState(false);
  const [preview, setPreview] = useState<{
    jobId: string;
    status: string;
    totalRows: number;
    validRows: number;
    warningRows: number;
    errorRows: number;
    errors: Array<{
      sheetName: string;
      rowNumber: number;
      columnName: string;
      skuRef?: string;
      severity: string;
      message: string;
    }>;
  } | null>(null);
  const [commitResult, setCommitResult] = useState<ImportJobSummary | null>(null);

  const handleDryRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please choose an .xlsx workbook first.");
      return;
    }
    setValidating(true);
    setCommitResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/pim/excel/validate", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Validation failed.");
        return;
      }
      setPreview(data);
      toast.success(`Dry-run complete: ${data.validRows}/${data.totalRows} valid products.`);
    } finally {
      setValidating(false);
    }
  };

  const handleCommit = async () => {
    if (!preview?.jobId) return;
    setCommitting(true);
    try {
      const res = await fetch("/api/pim/excel/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: preview.jobId,
          importMode,
          requireAllValid,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Import failed.");
        return;
      }
      setCommitResult(data.job);
      toast.success(
        data.job.status === "QUEUED"
          ? "Large import queued for background worker!"
          : `Import completed: ${data.job.createdCount} created, ${data.job.updatedCount} updated.`
      );
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Header & Template Downloads */}
      <div className="bg-white p-5 rounded-2xl border border-[#EAE4DC] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-xl font-bold text-[#202321] flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[#B38B45]" />
              Quick Bulk Product Upload &amp; Export
            </h1>
            <p className="text-slate-500 mt-0.5">
              Fill a single easy <strong>Products</strong> sheet (SKU, Name, Category, Price, Stock, Image) and upload below. Supports both Quick 1-Sheet and 11-Sheet workbooks.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/pim/excel/template?mode=blank&format=simple"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] font-semibold hover:border-[#B38B45]"
            >
              <Download className="w-3.5 h-3.5" /> Simple Blank Sheet
            </a>
            <a
              href="/api/pim/excel/template?mode=sample&format=simple"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] font-semibold hover:border-[#B38B45]"
            >
              <Download className="w-3.5 h-3.5" /> Simple Sample Sheet
            </a>
            <a
              href="/api/pim/excel/export?format=simple"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#202321] text-white font-semibold hover:bg-black"
            >
              <Download className="w-3.5 h-3.5 text-[#D4AF37]" /> Export Catalog (1-Sheet)
            </a>
            <a
              href="/api/pim/excel/export?format=simple&status=ALL"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] font-semibold hover:border-[#B38B45]"
            >
              <Download className="w-3.5 h-3.5" /> Export All (incl. Drafts)
            </a>
          </div>
        </div>

        <div className="pt-3 border-t border-[#EAE4DC] flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
          <span>Need multi-channel, compliance &amp; dynamic attribute sheets?</span>
          <a href="/api/pim/excel/template?mode=blank&format=enterprise" className="underline hover:text-[#202321]">
            11-Sheet Blank
          </a>
          <span>·</span>
          <a href="/api/pim/excel/template?mode=sample&format=enterprise" className="underline hover:text-[#202321]">
            11-Sheet Sample
          </a>
          <span>·</span>
          <a href="/api/pim/excel/export?format=enterprise" className="underline hover:text-[#202321]">
            11-Sheet Export
          </a>
        </div>
      </div>

      {/* Upload & Dry-Run Card */}
      <form
        onSubmit={handleDryRun}
        className="bg-white p-6 rounded-2xl border border-[#EAE4DC] space-y-4"
      >
        <h2 className="font-heading text-base font-bold text-[#202321]">
          Step 1: Upload &amp; Dry-Run Validate (.xlsx)
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="flex-1 min-w-[240px] px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]"
          />
          <button
            type="submit"
            disabled={validating || !file}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#202321] text-white font-bold uppercase tracking-wider hover:bg-black disabled:opacity-50"
          >
            {validating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-[#D4AF37]" />}
            <span>Run Dry-Run Validation</span>
          </button>
        </div>
      </form>

      {/* Preview & Commit Controls */}
      {preview && (
        <div className="bg-white p-6 rounded-2xl border border-[#EAE4DC] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EAE4DC]">
            <h2 className="font-heading text-base font-bold text-[#202321]">
              Step 2: Validation Preview (No Changes Committed Yet)
            </h2>
            {preview.errors.length > 0 && (
              <a
                href={`/api/pim/excel/jobs/${preview.jobId}/errors`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Download Error Report (.xlsx)
              </a>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC]">
              <span className="text-slate-500">Total Products</span>
              <p className="text-lg font-bold">{preview.totalRows}</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
              <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Valid</span>
              <p className="text-lg font-bold">{preview.validRows}</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
              <span className="inline-flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> Warnings</span>
              <p className="text-lg font-bold">{preview.warningRows}</p>
            </div>
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800">
              <span className="inline-flex items-center gap-1"><XCircle className="w-3.5 h-3.5" /> Errors</span>
              <p className="text-lg font-bold">{preview.errorRows}</p>
            </div>
          </div>

          {preview.errors.length > 0 && (
            <div className="max-h-56 overflow-y-auto border border-[#EAE4DC] rounded-xl">
              <table className="w-full text-left">
                <thead className="bg-[#FAF8F5] text-slate-500 sticky top-0">
                  <tr>
                    <th className="p-2.5">Sheet</th>
                    <th className="p-2.5">Row</th>
                    <th className="p-2.5">Column</th>
                    <th className="p-2.5">SKU</th>
                    <th className="p-2.5">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4DC]">
                  {preview.errors.slice(0, 50).map((e, i) => (
                    <tr key={i}>
                      <td className="p-2.5 font-medium">{e.sheetName}</td>
                      <td className="p-2.5 font-mono">{e.rowNumber}</td>
                      <td className="p-2.5 font-mono">{e.columnName}</td>
                      <td className="p-2.5 font-mono">{e.skuRef || "-"}</td>
                      <td className="p-2.5 text-red-700">{e.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#EAE4DC]">
            <div className="flex flex-wrap items-center gap-4">
              <select
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as PimImportMode)}
                className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5] font-semibold"
              >
                <option value="UPSERT_SAFE">Upsert Safe (Create New + Update Matched)</option>
                <option value="CREATE_ONLY">Create Only (Skip Existing)</option>
                <option value="UPDATE_EXISTING">Update Existing Only</option>
              </select>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={requireAllValid}
                  onChange={(e) => setRequireAllValid(e.target.checked)}
                />
                <span>Require all rows valid before commit</span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleCommit}
              disabled={committing || preview.validRows === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-bold uppercase tracking-wider hover:bg-emerald-800 disabled:opacity-50"
            >
              {committing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>Confirm &amp; Commit Import</span>
            </button>
          </div>
        </div>
      )}

      {commitResult && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
          <strong>Import Summary ({commitResult.status}):</strong>{" "}
          Created {commitResult.createdCount} · Updated {commitResult.updatedCount} · Skipped {commitResult.skippedCount} · Failed {commitResult.failedCount}
        </div>
      )}

      {/* Import History */}
      <div className="bg-white p-5 rounded-2xl border border-[#EAE4DC] space-y-3">
        <h3 className="font-heading text-sm font-bold text-[#202321]">Recent Bulk Import Jobs</h3>
        {recentJobs.length === 0 ? (
          <p className="text-slate-500">No bulk import jobs recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="text-slate-500 border-b border-[#EAE4DC]">
                <tr>
                  <th className="py-2 pr-3">File</th>
                  <th className="py-2 pr-3">Mode</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Created / Updated / Failed</th>
                  <th className="py-2">Errors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE4DC]">
                {recentJobs.map((j) => (
                  <tr key={j.id}>
                    <td className="py-2 pr-3 font-medium">{j.fileName}</td>
                    <td className="py-2 pr-3 font-mono">{j.importMode}</td>
                    <td className="py-2 pr-3 font-semibold">{j.status}</td>
                    <td className="py-2 pr-3 font-mono">
                      +{j.createdCount} / ~{j.updatedCount} / !{j.failedCount}
                    </td>
                    <td className="py-2">
                      {j.errorRows > 0 ? (
                        <a
                          href={`/api/pim/excel/jobs/${j.id}/errors`}
                          className="text-red-700 underline"
                        >
                          {j.errorRows} errors (.xlsx)
                        </a>
                      ) : (
                        "0"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
