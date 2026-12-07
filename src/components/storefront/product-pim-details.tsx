import { ShieldCheck, AlertTriangle, PackageOpen, HelpCircle, CheckCircle2, Sparkles } from "lucide-react";

interface ProductPimDetailsProps {
  highlights?: string[];
  boxContents?: string[];
  warrantySummary?: string | null;
  isStem?: boolean;
  countryOfOrigin?: string | null;
  brand?: string | null;
  assemblyRequirement?: string | null;
  pieceCount?: number | null;
  dynamicSpecs: Array<{ label: string; value: string; unit?: string | null }>;
  compliance?: {
    bisApplicable: boolean;
    bisLicenceRef: string | null;
    verificationStatus: string;
    ageWarning: string | null;
    chokingHazard: boolean;
    smallPartsWarning: boolean;
    manufacturerImporter: string | null;
  } | null;
  shipping?: {
    dispatchSlaHours: number;
    returnEligible: boolean;
    returnWindowDays: number;
  } | null;
  faqs?: Array<{ id: string; question: string; answer: string }>;
}

export function ProductPimDetails({
  highlights = [],
  boxContents = [],
  warrantySummary,
  isStem,
  countryOfOrigin,
  brand,
  assemblyRequirement,
  pieceCount,
  dynamicSpecs,
  compliance,
  shipping,
  faqs = [],
}: ProductPimDetailsProps) {
  const hasAny =
    highlights.length > 0 ||
    boxContents.length > 0 ||
    dynamicSpecs.length > 0 ||
    compliance ||
    faqs.length > 0 ||
    warrantySummary;

  if (!hasAny) return null;

  return (
    <section className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
      {/* Highlights & Box Contents */}
      {(highlights.length > 0 || boxContents.length > 0 || isStem) && (
        <div className="bg-white p-6 rounded-2xl border border-[#EAE4DC] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#202321]">
              Highlights &amp; What&apos;s in the Box
            </h2>
            {isStem && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                <Sparkles className="w-3 h-3" /> STEM Toy
              </span>
            )}
          </div>

          {highlights.length > 0 && (
            <ul className="space-y-1.5 text-slate-700">
              {highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 mt-0.5 shrink-0" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}

          {boxContents.length > 0 && (
            <div className="pt-3 border-t border-[#EAE4DC]">
              <p className="font-bold text-[#202321] mb-1.5 flex items-center gap-1.5">
                <PackageOpen className="w-3.5 h-3.5 text-[#B38B45]" /> What&apos;s in the Box
              </p>
              <ul className="list-disc list-inside text-slate-600 space-y-1">
                {boxContents.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Specifications & Safety */}
      <div className="bg-white p-6 rounded-2xl border border-[#EAE4DC] space-y-4">
        <h2 className="font-heading text-base font-bold text-[#202321]">
          Specifications &amp; Safety Information
        </h2>

        <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-slate-600">
          {brand && (
            <>
              <span className="font-medium text-slate-500">Brand</span>
              <span className="font-semibold text-[#202321]">{brand}</span>
            </>
          )}
          {countryOfOrigin && (
            <>
              <span className="font-medium text-slate-500">Country of Origin</span>
              <span className="font-semibold text-[#202321]">{countryOfOrigin}</span>
            </>
          )}
          {pieceCount && (
            <>
              <span className="font-medium text-slate-500">Piece Count</span>
              <span className="font-semibold text-[#202321]">{pieceCount} pcs</span>
            </>
          )}
          {assemblyRequirement && assemblyRequirement !== "NONE" && (
            <>
              <span className="font-medium text-slate-500">Assembly</span>
              <span className="font-semibold text-[#202321]">{assemblyRequirement.replace(/_/g, " ")}</span>
            </>
          )}
          {dynamicSpecs.map((spec, idx) => (
            <div key={idx} className="contents">
              <span className="font-medium text-slate-500">{spec.label}</span>
              <span className="font-semibold text-[#202321]">
                {spec.value}
                {spec.unit ? ` ${spec.unit}` : ""}
              </span>
            </div>
          ))}
        </div>

        {compliance && (
          <div className="pt-3 border-t border-[#EAE4DC] space-y-2">
            {compliance.bisApplicable && compliance.verificationStatus === "VERIFIED" && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  BIS / ISI Certified {compliance.bisLicenceRef ? `(${compliance.bisLicenceRef})` : ""}
                </span>
              </div>
            )}
            {(compliance.ageWarning || compliance.chokingHazard || compliance.smallPartsWarning) && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Safety Warning</p>
                  <p>
                    {compliance.ageWarning || "Not suitable for children under 3 years."}
                    {compliance.chokingHazard ? " Choking hazard." : ""}
                    {compliance.smallPartsWarning ? " Contains small parts." : ""}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {(warrantySummary || shipping) && (
          <div className="pt-3 border-t border-[#EAE4DC] text-[11px] text-slate-500 space-y-1">
            {warrantySummary && <p>Warranty: <strong className="text-[#202321]">{warrantySummary}</strong></p>}
            {shipping && (
              <p>
                Dispatches within <strong className="text-[#202321]">{shipping.dispatchSlaHours} hours</strong> ·{" "}
                {shipping.returnEligible
                  ? `${shipping.returnWindowDays}-day return eligible`
                  : "Non-returnable item"}
              </p>
            )}
          </div>
        )}
      </div>

      {/* FAQs */}
      {faqs.length > 0 && (
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-[#EAE4DC] space-y-3">
          <h2 className="font-heading text-base font-bold text-[#202321] flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#B38B45]" /> Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {faqs.map((f) => (
              <div key={f.id} className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC]">
                <p className="font-bold text-[#202321]">{f.question}</p>
                <p className="text-slate-600 mt-1">{f.answer}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
