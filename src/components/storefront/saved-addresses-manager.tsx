"use client";

import { useState, useTransition } from "react";
import {
  MapPin,
  Plus,
  Trash2,
  Edit2,
  Check,
  Star,
  Loader2,
  X,
  Phone,
  User,
  Building,
} from "lucide-react";
import {
  createSavedAddressAction,
  updateSavedAddressAction,
  deleteSavedAddressAction,
  setDefaultAddressAction,
  AddressInput,
} from "@/actions/address.actions";
import { toast } from "sonner";

interface AddressRecord {
  id: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

interface SavedAddressesManagerProps {
  initialAddresses: AddressRecord[];
}

export function SavedAddressesManager({ initialAddresses }: SavedAddressesManagerProps) {
  const [addresses, setAddresses] = useState<AddressRecord[]>(initialAddresses);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<AddressRecord | null>(null);
  const [isPending, startTransition] = useTransition();

  // Form State
  const [form, setForm] = useState<AddressInput>({
    recipientName: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "Tamil Nadu",
    pincode: "",
    isDefault: false,
  });

  const openAddModal = () => {
    setEditingAddress(null);
    setForm({
      recipientName: "",
      phone: "",
      line1: "",
      line2: "",
      city: "",
      state: "Tamil Nadu",
      pincode: "",
      isDefault: addresses.length === 0,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (addr: AddressRecord) => {
    setEditingAddress(addr);
    setForm({
      recipientName: addr.recipientName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 || "",
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      isDefault: addr.isDefault,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      if (editingAddress) {
        const res = await updateSavedAddressAction(editingAddress.id, form);
        if (res.success && res.address) {
          toast.success("Delivery address updated successfully!");
          setAddresses((prev) =>
            prev.map((a) => (a.id === editingAddress.id ? (res.address as AddressRecord) : a))
          );
          setIsModalOpen(false);
        } else {
          toast.error(res.error || "Failed to update address.");
        }
      } else {
        const res = await createSavedAddressAction(form);
        if (res.success && res.address) {
          toast.success("New delivery address saved!");
          setAddresses((prev) => [
            res.address.isDefault ? { ...res.address, isDefault: true } : res.address,
            ...prev.map((a) => (res.address?.isDefault ? { ...a, isDefault: false } : a)),
          ]);
          setIsModalOpen(false);
        } else {
          toast.error(res.error || "Failed to save address.");
        }
      }
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to remove this delivery address?")) return;

    startTransition(async () => {
      const res = await deleteSavedAddressAction(id);
      if (res.success) {
        toast.success("Address removed.");
        setAddresses((prev) => prev.filter((a) => a.id !== id));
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
          prev.map((a) => ({
            ...a,
            isDefault: a.id === id,
          }))
        );
      } else {
        toast.error(res.error || "Failed to update default address.");
      }
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-[#ebdcd0] p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#ebdcd0]">
        <div>
          <h2 className="font-serif text-lg text-[#2c1620] flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#B38B45]" />
            <span>Saved Delivery Addresses</span>
          </h2>
          <p className="text-xs text-[#8c6e61] mt-0.5">
            Manage your delivery destinations for instant 1-click checkout.
          </p>
        </div>

        <button
          onClick={openAddModal}
          type="button"
          className="px-3.5 py-2 text-xs font-semibold bg-[#460329] hover:bg-[#6c2348] text-white rounded-xl transition-colors flex items-center gap-1.5 shadow-2xs self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Address</span>
        </button>
      </div>

      {addresses.length === 0 ? (
        <div className="py-8 text-center bg-[#FAF8F4] rounded-xl border border-dashed border-[#ebdcd0] p-6">
          <MapPin className="w-8 h-8 text-[#ba998c] mx-auto mb-2 opacity-60" />
          <p className="text-xs font-semibold text-[#2c1620]">No saved delivery addresses yet</p>
          <p className="text-[11px] text-[#8c6e61] mt-1 max-w-sm mx-auto">
            Save your home or office address once to enjoy swift checkout across all future orders.
          </p>
          <button
            onClick={openAddModal}
            className="mt-3 text-xs text-[#B38B45] font-semibold hover:underline inline-flex items-center gap-1"
          >
            <span>Add your first address now</span> &rarr;
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`p-4 rounded-xl border transition-all relative flex flex-col justify-between ${
                addr.isDefault
                  ? "bg-[#FAF6EE]/60 border-[#B38B45] shadow-xs ring-1 ring-[#B38B45]/20"
                  : "bg-[#FFFDF9] border-[#ebdcd0] hover:border-[#ba998c]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold font-serif text-[#2c1620] truncate">
                    {addr.recipientName}
                  </span>
                  {addr.isDefault && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#B38B45]/15 text-[#8F6B23] border border-[#B38B45]/30 shrink-0 flex items-center gap-1">
                      <Star className="w-2.5 h-2.5 fill-current" /> Default
                    </span>
                  )}
                </div>

                <div className="text-xs text-[#5c4a41] space-y-0.5 leading-relaxed">
                  <p>{addr.line1}</p>
                  {addr.line2 && <p>{addr.line2}</p>}
                  <p className="font-medium text-[#2c1620]">
                    {addr.city}, {addr.state} - <span className="font-mono">{addr.pincode}</span>
                  </p>
                  <p className="text-[11px] text-[#8c6e61] pt-1.5 flex items-center gap-1 font-mono">
                    <Phone className="w-3 h-3 text-[#B38B45]" /> {addr.phone}
                  </p>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="mt-4 pt-3 border-t border-[#ebdcd0]/60 flex items-center justify-between text-xs">
                <div>
                  {!addr.isDefault && (
                    <button
                      onClick={() => handleSetDefault(addr.id)}
                      disabled={isPending}
                      className="text-[11px] text-[#B38B45] font-semibold hover:underline"
                    >
                      Set as default
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditModal(addr)}
                    disabled={isPending}
                    className="p-1.5 text-slate-500 hover:text-[#2c1620] rounded hover:bg-black/5 transition-colors"
                    title="Edit address"
                    aria-label="Edit address"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(addr.id)}
                    disabled={isPending}
                    className="p-1.5 text-rose-500 hover:text-rose-700 rounded hover:bg-rose-50 transition-colors"
                    title="Delete address"
                    aria-label="Delete address"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Address Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-[#ebdcd0] shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ebdcd0] bg-[#FAF8F5]">
              <h3 className="font-serif text-base text-[#2c1620]">
                {editingAddress ? "Edit Delivery Address" : "Add New Delivery Address"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-[#2c1620] transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#2c1620] mb-1">
                    Recipient Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.recipientName}
                    onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
                    placeholder="e.g. Priya Sharma"
                    className="w-full px-3 py-2 rounded-lg border border-[#ebdcd0] bg-[#FAF8F5] focus:outline-none focus:border-[#B38B45]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#2c1620] mb-1">
                    Contact Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="10-digit mobile number"
                    className="w-full px-3 py-2 rounded-lg border border-[#ebdcd0] bg-[#FAF8F5] font-mono focus:outline-none focus:border-[#B38B45]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#2c1620] mb-1">
                  Street Address &amp; House / Flat No. *
                </label>
                <input
                  type="text"
                  required
                  value={form.line1}
                  onChange={(e) => setForm({ ...form, line1: e.target.value })}
                  placeholder="e.g. Flat 4B, Lotus Apartments, 12th Cross St"
                  className="w-full px-3 py-2 rounded-lg border border-[#ebdcd0] bg-[#FAF8F5] focus:outline-none focus:border-[#B38B45]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#2c1620] mb-1">
                  Landmark / Area (Optional)
                </label>
                <input
                  type="text"
                  value={form.line2 || ""}
                  onChange={(e) => setForm({ ...form, line2: e.target.value })}
                  placeholder="e.g. Near St. Thomas Church"
                  className="w-full px-3 py-2 rounded-lg border border-[#ebdcd0] bg-[#FAF8F5] focus:outline-none focus:border-[#B38B45]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#2c1620] mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Chennai"
                    className="w-full px-3 py-2 rounded-lg border border-[#ebdcd0] bg-[#FAF8F5] focus:outline-none focus:border-[#B38B45]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#2c1620] mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    placeholder="Tamil Nadu"
                    className="w-full px-3 py-2 rounded-lg border border-[#ebdcd0] bg-[#FAF8F5] focus:outline-none focus:border-[#B38B45]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#2c1620] mb-1">
                    Pincode *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, "") })}
                    placeholder="600028"
                    className="w-full px-3 py-2 rounded-lg border border-[#ebdcd0] bg-[#FAF8F5] font-mono focus:outline-none focus:border-[#B38B45]"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="modal-is-default"
                  checked={form.isDefault || false}
                  onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                  className="rounded border-[#ebdcd0] text-[#B38B45] focus:ring-[#B38B45]"
                />
                <label htmlFor="modal-is-default" className="text-xs text-[#2c1620] cursor-pointer">
                  Make this my default delivery address
                </label>
              </div>

              <div className="pt-4 border-t border-[#ebdcd0] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 text-xs font-semibold rounded-xl bg-[#460329] hover:bg-[#6c2348] text-white transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingAddress ? "Save Changes" : "Save Address"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

