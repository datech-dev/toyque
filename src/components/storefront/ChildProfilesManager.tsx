"use client";

import { useState, useTransition } from "react";
import { Baby, Plus, Edit2, Trash2, Calendar, ShieldCheck, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  createCustomerChildAction,
  updateCustomerChildAction,
  deleteCustomerChildAction,
} from "@/actions/customer-account.actions";
import { calculateChildAge, type CalculatedChildAge } from "@/lib/child-age";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

export interface ChildProfileRecord {
  id: string;
  childName: string | null;
  gender: "BOY" | "GIRL" | "PREFER_NOT_TO_SAY" | null;
  dateOfBirth: string | Date;
  age?: CalculatedChildAge;
}

interface ChildProfilesManagerProps {
  initialChildren: ChildProfileRecord[];
}

function formatGender(gender: ChildProfileRecord["gender"]): string {
  if (gender === "BOY") return "Boy";
  if (gender === "GIRL") return "Girl";
  if (gender === "PREFER_NOT_TO_SAY") return "Prefer not to say";
  return "Not specified";
}

export function ChildProfilesManager({
  initialChildren,
}: ChildProfilesManagerProps) {
  const [children, setChildren] = useState<ChildProfileRecord[]>(initialChildren);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingChild, setEditingChild] = useState<ChildProfileRecord | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [childName, setChildName] = useState("");
  const [gender, setGender] = useState<"" | "BOY" | "GIRL" | "PREFER_NOT_TO_SAY">("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [parentalConsentGiven, setParentalConsentGiven] = useState(true);
  const [formError, setFormError] = useState("");

  const todayIso = new Date().toISOString().split("T")[0];

  const openAddModal = () => {
    setEditingChild(null);
    setChildName("");
    setGender("");
    setDateOfBirth("");
    setParentalConsentGiven(true);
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
    setParentalConsentGiven(true);
    setFormError("");
    setIsModalOpen(true);
  };

  const previewAge = dateOfBirth ? calculateChildAge(dateOfBirth) : null;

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
      setFormError("Please confirm parental consent to save this child profile.");
      return;
    }

    startTransition(async () => {
      const payload = {
        childName: childName.trim() || null,
        gender: gender || null,
        dateOfBirth,
        parentalConsentGiven,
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
            <span>My Children</span>
          </h2>
          <p className="text-xs text-[#4A4F78] mt-0.5">
            Optional profiles to help you pick age-appropriate toys. Ages update automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#1E2251] bg-[#FFC93C] rounded-xl hover:bg-[#F5B400] transition-colors shadow-xs cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Child</span>
        </button>
      </div>

      <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#EDF3FF]/60 border border-[#E2E5F0] text-[11px] text-[#4A4F78]">
        <ShieldCheck className="w-4 h-4 text-[#1FA86A] shrink-0 mt-0.5" />
        <span>
          <strong className="text-[#1E2251]">Privacy &amp; Parental Consent:</strong> Child
          profiles are completely optional, visible only to your account, and never exposed publicly.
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
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#1E2251]">
                        {child.childName || "Little Explorer"}
                      </h3>
                      <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EDF3FF] text-[#1E2251]">
                        {formatGender(child.gender)}
                      </span>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#FFC93C]/30 text-[#1E2251]">
                      {computedAge.formatted}
                    </span>
                  </div>

                  <p className="text-xs text-[#4A4F78] flex items-center gap-1.5 pt-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Born {dobFormatted}</span>
                  </p>
                </div>

                <div className="pt-3 border-t border-[#E2E5F0] flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(child)}
                    className="p-1.5 rounded-lg text-[#4A4F78] hover:text-[#1E2251] hover:bg-[#EDF3FF] transition-colors cursor-pointer"
                    aria-label="Edit Child Profile"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTargetId(child.id)}
                    className="p-1.5 rounded-lg text-[#4A4F78] hover:text-[#C0392B] hover:bg-[#FFF2F1] transition-colors cursor-pointer"
                    aria-label="Delete Child Profile"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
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

              {previewAge && (
                <div className="p-3 rounded-xl bg-[#EDF3FF]/60 border border-[#E2E5F0] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#4A4F78]">Calculated Age (Display Only)</span>
                  <span className="font-extrabold text-[#1E2251]">{previewAge.formatted}</span>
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

              <label className="flex items-start gap-2.5 text-[11px] text-[#4A4F78] cursor-pointer">
                <input
                  type="checkbox"
                  checked={parentalConsentGiven}
                  onChange={(e) => setParentalConsentGiven(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-[#E2E5F0] text-[#1E2251]"
                />
                <span>
                  I confirm I am the parent or legal guardian and consent to storing this optional profile privately in my TOYQUE account.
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
