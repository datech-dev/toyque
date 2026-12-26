"use client";

import { useState, useTransition } from "react";
import { Baby, Plus, Edit2, Trash2, Calendar, ShieldCheck, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  createCustomerChildAction,
  updateCustomerChildAction,
  deleteCustomerChildAction,
} from "@/actions/customer-account.actions";
import {
  calculateChildAge,
  getChildAgeSegment,
  type CalculatedChildAge,
} from "@/lib/child-age";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

export interface InterestCategoryOption {
  id: string;
  name: string;
  slug: string;
}

export interface ChildProfileRecord {
  id: string;
  childName: string | null;
  gender: "BOY" | "GIRL" | "PREFER_NOT_TO_SAY" | null;
  dateOfBirth: string | Date;
  age?: CalculatedChildAge;
  ageSegment?: {
    key: string;
    label: string;
    rangeLabel: string;
  };
  interests?: InterestCategoryOption[];
  interestCategoryIds?: string[];
}

interface ChildProfilesManagerProps {
  initialChildren: ChildProfileRecord[];
  availableCategories?: InterestCategoryOption[];
}

function formatGender(gender: ChildProfileRecord["gender"]): string {
  if (gender === "BOY") return "Boy";
  if (gender === "GIRL") return "Girl";
  if (gender === "PREFER_NOT_TO_SAY") return "Prefer not to say";
  return "Not specified";
}

export function ChildProfilesManager({
  initialChildren,
  availableCategories = [],
}: ChildProfilesManagerProps) {
  const [children, setChildren] = useState<ChildProfileRecord[]>(initialChildren);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingChild, setEditingChild] = useState<ChildProfileRecord | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [childName, setChildName] = useState("");
  const [gender, setGender] = useState<"" | "BOY" | "GIRL" | "PREFER_NOT_TO_SAY">("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [selectedInterestIds, setSelectedInterestIds] = useState<string[]>([]);
  const [parentalConsentGiven, setParentalConsentGiven] = useState(false);
  const [formError, setFormError] = useState("");

  const todayIso = new Date().toISOString().split("T")[0];

  const openAddModal = () => {
    setEditingChild(null);
    setChildName("");
    setGender("");
    setDateOfBirth("");
    setSelectedInterestIds([]);
    setParentalConsentGiven(false);
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (child: ChildProfileRecord) => {
    setEditingChild(child);
    setChildName(child.childName || "");
    setGender(child.gender || "");
    const dob =
      typeof child.dateOfBirth === "string"
        ? child.dateOfBirth.split("T")[0]
        : child.dateOfBirth.toISOString().split("T")[0];
    setDateOfBirth(dob);
    setSelectedInterestIds(
      child.interestCategoryIds ??
        child.interests?.map((i) => i.id) ??
        []
    );
    setParentalConsentGiven(true);
    setFormError("");
    setIsModalOpen(true);
  };

  const toggleInterest = (categoryId: string) => {
    setSelectedInterestIds((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const previewAge = dateOfBirth ? calculateChildAge(dateOfBirth) : null;
  const previewSegment = dateOfBirth ? getChildAgeSegment(dateOfBirth) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!dateOfBirth) {
      setFormError("Child date of birth is required.");
      return;
    }
    if (new Date(dateOfBirth) > new Date()) {
      setFormError("Date of birth cannot be in the future.");
      return;
    }
    if (!parentalConsentGiven) {
      setFormError("Please confirm verifiable parental consent to save this child profile.");
      return;
    }

    startTransition(async () => {
      const payload = {
        childName: childName.trim() || null,
        gender: gender || null,
        dateOfBirth,
        parentalConsentGiven,
        interestCategoryIds: selectedInterestIds,
      };

      if (editingChild) {
        const res = await updateCustomerChildAction(editingChild.id, payload);
        if (res.success && res.data) {
          toast.success("Child profile updated!");
          setChildren((prev) =>
            prev.map((c) => (c.id === editingChild.id ? res.data : c))
          );
          setIsModalOpen(false);
        } else {
          setFormError(res.error || "Failed to update child profile.");
        }
      } else {
        const res = await createCustomerChildAction(payload);
        if (res.success && res.data) {
          toast.success("Child profile added!");
          setChildren((prev) => [res.data, ...prev]);
          setIsModalOpen(false);
        } else {
          setFormError(res.error || "Failed to add child profile.");
        }
      }
    });
  };

  const confirmDelete = () => {
    if (!deleteTargetId) return;
    const id = deleteTargetId;
    startTransition(async () => {
      const res = await deleteCustomerChildAction(id);
      if (res.success) {
        toast.success("Child profile removed.");
        setChildren((prev) => prev.filter((c) => c.id !== id));
        setDeleteTargetId(null);
      } else {
        toast.error(res.error || "Failed to delete child profile.");
      }
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2E5F0] p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E5F0]">
        <div>
          <h2 className="text-lg font-extrabold text-[#1E2251] flex items-center gap-2">
            <Baby className="w-5 h-5 text-[#F5B400]" />
            <span>My Little Ones</span>
          </h2>
          <p className="text-xs text-[#4A4F78] mt-0.5">
            Optional profiles for age-appropriate toy recommendations and personalised offers. Ages update automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#1E2251] bg-[#FFC93C] rounded-xl hover:bg-[#F5B400] transition-colors shadow-xs cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{children.length > 0 ? "Add Another Child" : "Add Child"}</span>
        </button>
      </div>

      <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#EDF3FF]/60 border border-[#E2E5F0] text-[11px] text-[#4A4F78] leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-[#1FA86A] shrink-0 mt-0.5" />
        <span>
          <strong className="text-[#1E2251]">Privacy &amp; DPDP Parental Consent:</strong> We
          collect optional child profiles solely to help parents find age-appropriate toys. Profiles
          are private to your account, never exposed publicly, never used for behavioural
          advertising, and can be deleted anytime.
        </span>
      </div>

      {children.length === 0 ? (
        <div className="text-center py-10 bg-[#EDF3FF]/40 rounded-xl border border-dashed border-[#E2E5F0]">
          <Baby className="w-8 h-8 text-[#4A4F78] mx-auto mb-2 opacity-60" />
          <p className="text-sm font-bold text-[#1E2251]">No child profiles added yet</p>
          <p className="text-xs text-[#4A4F78] mt-1 mb-4">
            Add your children&apos;s birthdates to see their current age in years and months.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2 text-xs font-bold text-white bg-[#1E2251] rounded-xl hover:opacity-90 transition-opacity cursor-pointer"
          >
            Add Child Profile
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {children.map((child) => {
            const computedAge = child.age || calculateChildAge(child.dateOfBirth);
            const segmentLabel =
              child.ageSegment?.label || getChildAgeSegment(child.dateOfBirth).label;
            const dobFormatted = new Date(child.dateOfBirth).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            });

            return (
              <div
                key={child.id}
                className="p-4 rounded-xl border border-[#E2E5F0] bg-white hover:border-[#1E2251]/40 transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#1E2251]">
                        {child.childName || "Little Explorer"}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EDF3FF] text-[#1E2251]">
                          {segmentLabel}
                        </span>
                        {child.gender && (
                          <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-[#4A4F78]">
                            {formatGender(child.gender)}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#FFC93C]/30 text-[#1E2251] shrink-0">
                      {computedAge.formatted}
                    </span>
                  </div>

                  <p className="text-xs text-[#4A4F78] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Born {dobFormatted}</span>
                  </p>

                  {child.interests && child.interests.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {child.interests.map((interest) => (
                        <span
                          key={interest.id}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200"
                        >
                          {interest.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E2E5F0] flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(child)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#4A4F78] hover:text-[#1E2251] hover:bg-[#EDF3FF] transition-colors cursor-pointer"
                    aria-label="Edit Child Profile"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTargetId(child.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#4A4F78] hover:text-[#C0392B] hover:bg-[#FFF2F1] transition-colors cursor-pointer"
                    aria-label="Delete Child Profile"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Child Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2251]/45 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#E2E5F0] w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E5F0] flex items-center justify-between bg-[#EDF3FF]/50">
              <h3 className="text-base font-extrabold text-[#1E2251]">
                {editingChild ? "Edit Child Profile" : "Add Child Profile"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-[#4A4F78] hover:text-[#1E2251]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-[#FFF2F1] border border-[#FECACA] text-[#C0392B] text-xs font-medium">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Child Name / Nickname <span className="text-[#4A4F78] font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="e.g., Aarav or Champ"
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Child Date of Birth <span className="text-[#E8473D]">*</span>
                </label>
                <input
                  type="date"
                  required
                  max={todayIso}
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>

              {previewAge && previewSegment && (
                <div className="p-3 rounded-xl bg-[#EDF3FF]/60 border border-[#E2E5F0] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#4A4F78]">
                    Calculated Age &amp; Stage
                  </span>
                  <span className="font-extrabold text-[#1E2251]">
                    {previewAge.formatted} · {previewSegment.label}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Child Gender <span className="text-[#4A4F78] font-normal">(Optional)</span>
                </label>
                <select
                  value={gender}
                  onChange={(e) =>
                    setGender(e.target.value as "" | "BOY" | "GIRL" | "PREFER_NOT_TO_SAY")
                  }
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] bg-white focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                >
                  <option value="">Select gender</option>
                  <option value="BOY">Boy</option>
                  <option value="GIRL">Girl</option>
                  <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                </select>
              </div>

              {availableCategories.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-[#1E2251] mb-1.5">
                    Toy Interests <span className="text-[#4A4F78] font-normal">(Optional)</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2.5 rounded-xl border border-[#E2E5F0] bg-[#EDF3FF]/25">
                    {availableCategories.map((cat) => {
                      const active = selectedInterestIds.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => toggleInterest(cat.id)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                            active
                              ? "bg-[#1E2251] text-white border-[#1E2251]"
                              : "bg-white text-[#4A4F78] border-[#E2E5F0] hover:border-[#1E2251]"
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <label className="flex items-start gap-2.5 text-[11px] text-[#4A4F78] cursor-pointer leading-relaxed">
                <input
                  type="checkbox"
                  checked={parentalConsentGiven}
                  onChange={(e) => setParentalConsentGiven(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-[#E2E5F0] text-[#1E2251]"
                />
                <span>
                  I confirm I am the parent or legal guardian and give verifiable consent to store
                  this optional profile privately in my TOYQUE account for age-appropriate toy
                  recommendations, in line with applicable Indian DPDP Act requirements.
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E5F0]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-[#4A4F78] bg-[#EDF3FF]/60 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-bold text-[#1E2251] bg-[#FFC93C] hover:bg-[#F5B400] rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingChild ? "Update Child" : "Save Child"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
        title="Delete Child Profile"
        description="Are you sure you want to delete this child profile? This action cannot be undone."
        confirmLabel="Delete Profile"
        isLoading={isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
