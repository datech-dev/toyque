"use client";

import { useState, useTransition } from "react";
import {
  MapPin,
  Plus,
  Trash2,
  Edit2,
  Star,
  Phone,
  User,
  Home,
  Briefcase,
  Tag,
} from "lucide-react";
import {
  createSavedAddressAction,
  updateSavedAddressAction,
  deleteSavedAddressAction,
  setDefaultAddressAction,
} from "@/actions/address.actions";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  AddressFormModal,
  type SavedAddressRecord,
  type AddressFormPayload,
} from "./AddressFormModal";

interface SavedAddressesManagerProps {
  initialAddresses: SavedAddressRecord[];
}

function getAddressTypeLabel(addr: SavedAddressRecord): string {
  if (addr.addressType === "WORK") return "Work";
  if (addr.addressType === "OTHER") {
    return addr.customAddressLabel || "Other";
  }
  return "Home";
}

function formatFullAddress(addr: SavedAddressRecord): string {
  if (addr.houseFlatNumber && addr.street && addr.locality) {
    const parts = [
      addr.houseFlatNumber,
      addr.buildingName,
      addr.street,
      addr.locality,
      addr.landmark ? `Near ${addr.landmark}` : null,
    ].filter(Boolean);
    return parts.join(", ");
  }
  return [addr.line1, addr.line2].filter(Boolean).join(", ");
}

export function SavedAddressesManager({
  initialAddresses,
}: SavedAddressesManagerProps) {
  const [addresses, setAddresses] = useState<SavedAddressRecord[]>(initialAddresses);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<SavedAddressRecord | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const openAddModal = () => {
    setEditingAddress(null);
    setIsModalOpen(true);
  };

  const openEditModal = (addr: SavedAddressRecord) => {
    setEditingAddress(addr);
    setIsModalOpen(true);
  };

  const handleSave = async (
    payload: AddressFormPayload,
    editingId?: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (editingId) {
      const res = await updateSavedAddressAction(editingId, payload);
      if (res.success && res.address) {
        const updated = res.address as SavedAddressRecord;
        toast.success("Delivery address updated successfully!");
        setAddresses((prev) =>
          prev
            .map((a) =>
              a.id === editingId
                ? updated
                : updated.isDefault
                  ? { ...a, isDefault: false }
                  : a
            )
            .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
        );
        return { success: true };
      }
      return { success: false, error: res.error || "Failed to update address." };
    }

    const res = await createSavedAddressAction(payload);
    if (res.success && res.address) {
      const created = res.address as SavedAddressRecord;
      toast.success("New delivery address saved!");
      setAddresses((prev) =>
        [
          created,
          ...prev.map((a) => (created.isDefault ? { ...a, isDefault: false } : a)),
        ].sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
      );
      return { success: true };
    }
    return { success: false, error: res.error || "Failed to save address." };
  };

  const confirmDelete = () => {
    if (!deleteTargetId) return;
    const id = deleteTargetId;
    startTransition(async () => {
      const res = await deleteSavedAddressAction(id);
      if (res.success) {
        toast.success("Address removed.");
        setAddresses((prev) => {
          const remaining = prev.filter((a) => a.id !== id);
          const hadDefaultRemoved = prev.find((a) => a.id === id)?.isDefault;
          if (hadDefaultRemoved && remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
            return remaining.map((a, idx) => (idx === 0 ? { ...a, isDefault: true } : a));
          }
          return remaining;
        });
        setDeleteTargetId(null);
      } else {
        toast.error(res.error || "Failed to delete address.");
      }
    });
  };

  const handleSetDefault = (id: string) => {
    startTransition(async () => {
      const res = await setDefaultAddressAction(id);
      if (res.success) {
        toast.success("Default delivery address updated.");
        setAddresses((prev) =>
          prev
            .map((a) => ({ ...a, isDefault: a.id === id }))
            .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
        );
      } else {
        toast.error(res.error || "Failed to update default address.");
      }
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2E5F0] p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E5F0]">
        <div>
          <h2 className="text-lg font-extrabold text-[#1E2251] flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#F5B400]" />
            <span>My Delivery Addresses</span>
          </h2>
          <p className="text-xs text-[#4A4F78] mt-0.5">
            Save multiple delivery locations for faster checkout across India.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#1E2251] bg-[#FFC93C] rounded-xl hover:bg-[#F5B400] transition-colors shadow-xs cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Address</span>
        </button>
      </div>

      {addresses.length === 0 ? (
        <div className="text-center py-10 bg-[#EDF3FF]/40 rounded-xl border border-dashed border-[#E2E5F0]">
          <MapPin className="w-8 h-8 text-[#4A4F78] mx-auto mb-2 opacity-60" />
          <p className="text-sm font-bold text-[#1E2251]">No saved delivery addresses yet</p>
          <p className="text-xs text-[#4A4F78] mt-1 mb-4">
            Add your home, work, or gift delivery address for quick one-click checkout.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2 text-xs font-bold text-white bg-[#1E2251] rounded-xl hover:opacity-90 transition-opacity cursor-pointer"
          >
            Add First Address
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => {
            const typeLabel = getAddressTypeLabel(addr);
            return (
              <div
                key={addr.id}
                className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                  addr.isDefault
                    ? "border-[#1E2251] bg-[#EDF3FF]/45 shadow-xs"
                    : "border-[#E2E5F0] bg-white hover:border-[#4A4F78]/50"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#1E2251]">
                        <User className="w-3.5 h-3.5 text-[#4A4F78]" />
                        {addr.recipientName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EDF3FF] text-[#1E2251] border border-[#E2E5F0]">
                        {addr.addressType === "WORK" ? (
                          <Briefcase className="w-3 h-3" />
                        ) : addr.addressType === "OTHER" ? (
                          <Tag className="w-3 h-3" />
                        ) : (
                          <Home className="w-3 h-3" />
                        )}
                        {typeLabel}
                      </span>
                    </div>

                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFC93C] text-[#1E2251]">
                        <Star className="w-3 h-3 fill-[#1E2251]" />
                        Default
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-[#4A4F78] flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1 font-medium text-[#1E2251]">
                      <Phone className="w-3 h-3 text-[#4A4F78]" />
                      +91 {addr.mobileNumber || addr.phone}
                    </span>
                    {(addr.alternateMobileNumber || addr.alternatePhone) && (
                      <span>
                        Alt: +91 {addr.alternateMobileNumber || addr.alternatePhone}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#1E2251] leading-relaxed">
                    {formatFullAddress(addr)}
                  </p>
                  <p className="text-xs font-semibold text-[#1E2251]">
                    {addr.city}
                    {addr.district && addr.district !== addr.city ? `, ${addr.district}` : ""},{" "}
                    {addr.state} – <span className="font-mono">{addr.pincode}</span>
                    {addr.country && addr.country !== "India" ? `, ${addr.country}` : ""}
                  </p>

                  {addr.addressInstructions && (
                    <p className="text-[11px] text-[#4A4F78] bg-[#EDF3FF]/50 px-2.5 py-1.5 rounded-lg border border-[#E2E5F0]">
                      <strong className="text-[#1E2251]">Note:</strong> {addr.addressInstructions}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E2E5F0] flex items-center justify-between gap-2">
                  {!addr.isDefault ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr.id)}
                      disabled={isPending}
                      className="text-[11px] font-bold text-[#1E2251] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Set as Default
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-[#1FA86A]">
                      Preferred Delivery Address
                    </span>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(addr)}
                      disabled={isPending}
                      className="p-1.5 rounded-lg text-[#4A4F78] hover:text-[#1E2251] hover:bg-[#EDF3FF] transition-colors cursor-pointer"
                      title="Edit Address"
                      aria-label="Edit Address"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(addr.id)}
                      disabled={isPending}
                      className="p-1.5 rounded-lg text-[#4A4F78] hover:text-[#C0392B] hover:bg-[#FFF2F1] transition-colors cursor-pointer"
                      title="Delete Address"
                      aria-label="Delete Address"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AddressFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialAddress={editingAddress}
        defaultIsDefault={addresses.length === 0}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
        title="Delete Delivery Address"
        description="Are you sure you want to remove this saved delivery address? This action cannot be undone."
        confirmLabel="Delete Address"
        isLoading={isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
