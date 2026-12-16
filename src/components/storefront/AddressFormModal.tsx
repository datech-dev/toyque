"use client";

import { useState } from "react";
import { X, Loader2, MapPin, CheckCircle2, AlertCircle } from "lucide-react";
import {
  INDIAN_STATES_AND_UTS,
  SUPPORTED_COUNTRIES,
} from "@/lib/child-age";
import { normalizeMobileNumber } from "@/lib/validations/customer-account";

export interface SavedAddressRecord {
  id: string;
  recipientName: string;
  phone: string;
  mobileNumber?: string;
  alternatePhone?: string | null;
  alternateMobileNumber?: string | null;
  houseFlatNumber?: string | null;
  buildingName?: string | null;
  street?: string | null;
  locality?: string | null;
  landmark?: string | null;
  addressInstructions?: string | null;
  line1: string;
  line2?: string | null;
  pincode: string;
  city: string;
  district?: string | null;
  state: string;
  country?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  addressType?: "HOME" | "WORK" | "OTHER";
  customAddressLabel?: string | null;
  isDefault: boolean;
}

export interface AddressFormPayload {
  recipientName: string;
  mobileNumber: string;
  alternateMobileNumber: string | null;
  houseFlatNumber: string;
  buildingName: string | null;
  street: string;
  locality: string;
  landmark: string | null;
  addressInstructions: string | null;
  pincode: string;
  city: string;
  district: string;
  state: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  addressType: "HOME" | "WORK" | "OTHER";
  customAddressLabel: string | null;
  isDefault: boolean;
}

interface AddressFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialAddress?: SavedAddressRecord | null;
  defaultIsDefault?: boolean;
  onSave: (payload: AddressFormPayload, editingId?: string) => Promise<{ success: boolean; error?: string }>;
}

export function AddressFormModal({
  isOpen,
  onClose,
  initialAddress,
  defaultIsDefault = false,
  onSave,
}: AddressFormModalProps) {
  if (!isOpen) return null;

  return (
    <AddressFormModalInner
      key={initialAddress?.id ?? "new"}
      onClose={onClose}
      initialAddress={initialAddress}
      defaultIsDefault={defaultIsDefault}
      onSave={onSave}
    />
  );
}

function AddressFormModalInner({
  onClose,
  initialAddress,
  defaultIsDefault = false,
  onSave,
}: Omit<AddressFormModalProps, "isOpen">) {
  const [recipientName, setRecipientName] = useState(initialAddress?.recipientName || "");
  const [mobileNumber, setMobileNumber] = useState(
    initialAddress?.mobileNumber || initialAddress?.phone || ""
  );
  const [alternateMobileNumber, setAlternateMobileNumber] = useState(
    initialAddress?.alternateMobileNumber || initialAddress?.alternatePhone || ""
  );

  const [houseFlatNumber, setHouseFlatNumber] = useState(
    initialAddress?.houseFlatNumber || initialAddress?.line1 || ""
  );
  const [buildingName, setBuildingName] = useState(initialAddress?.buildingName || "");
  const [street, setStreet] = useState(initialAddress?.street || initialAddress?.line1 || "");
  const [locality, setLocality] = useState(
    initialAddress?.locality || initialAddress?.line2 || ""
  );
  const [landmark, setLandmark] = useState(initialAddress?.landmark || "");
  const [addressInstructions, setAddressInstructions] = useState(
    initialAddress?.addressInstructions || ""
  );

  const [pincode, setPincode] = useState(initialAddress?.pincode || "");
  const [city, setCity] = useState(initialAddress?.city || "");
  const [district, setDistrict] = useState(
    initialAddress?.district || initialAddress?.city || ""
  );
  const [state, setState] = useState(initialAddress?.state || "Tamil Nadu");
  const [country, setCountry] = useState(initialAddress?.country || "India");
  const [latitude, setLatitude] = useState(
    initialAddress?.latitude !== null && initialAddress?.latitude !== undefined
      ? String(initialAddress.latitude)
      : ""
  );
  const [longitude, setLongitude] = useState(
    initialAddress?.longitude !== null && initialAddress?.longitude !== undefined
      ? String(initialAddress.longitude)
      : ""
  );

  const [addressType, setAddressType] = useState<"HOME" | "WORK" | "OTHER">(
    initialAddress?.addressType || "HOME"
  );
  const [customAddressLabel, setCustomAddressLabel] = useState(
    initialAddress?.customAddressLabel || ""
  );
  const [isDefault, setIsDefault] = useState(
    initialAddress ? Boolean(initialAddress.isDefault) : defaultIsDefault
  );

  const [pinLookupLoading, setPinLookupLoading] = useState(false);
  const [pinLookupMessage, setPinLookupMessage] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const handlePincodeChange = async (value: string) => {
    const cleaned = value.replace(/\D/g, "").slice(0, 6);
    setPincode(cleaned);
    setPinLookupMessage(null);

    if (cleaned.length !== 6) return;
    if (!/^[1-9][0-9]{5}$/.test(cleaned)) {
      setPinLookupMessage({
        type: "error",
        text: "Indian PIN codes must be 6 digits and cannot start with 0.",
      });
      return;
    }

    setPinLookupLoading(true);
    try {
      const res = await fetch(`/api/location/pincode/${cleaned}`);
      const json = await res.json();

      if (res.ok && json.success && json.data?.found) {
        if (json.data.city) setCity(json.data.city);
        if (json.data.district) setDistrict(json.data.district);
        if (json.data.state) setState(json.data.state);
        if (json.data.country) setCountry(json.data.country);
        setPinLookupMessage({
          type: "success",
          text: `Autofilled: ${json.data.district}, ${json.data.state}`,
        });
      } else if (json.data?.serviceUnavailable) {
        setPinLookupMessage({
          type: "warning",
          text: json.data.message || "Lookup unavailable; please enter city, district, and state manually.",
        });
      } else {
        setPinLookupMessage({
          type: "error",
          text:
            json?.error?.message ||
            "PIN code not found. Please check or enter location details manually.",
        });
      }
    } catch {
      setPinLookupMessage({
        type: "warning",
        text: "Could not reach PIN lookup service. You can still enter location manually.",
      });
    } finally {
      setPinLookupLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (recipientName.trim().length < 2) {
      setFormError("Recipient full name must be at least 2 characters.");
      return;
    }
    const cleanPhone = normalizeMobileNumber(mobileNumber);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setFormError("Please enter a valid 10-digit contact mobile number.");
      return;
    }
    if (alternateMobileNumber.trim()) {
      const cleanAlt = normalizeMobileNumber(alternateMobileNumber);
      if (!/^[6-9]\d{9}$/.test(cleanAlt)) {
        setFormError("Please enter a valid 10-digit alternate mobile number.");
        return;
      }
    }
    if (!houseFlatNumber.trim() || !street.trim() || !locality.trim()) {
      setFormError("House/Flat number, Street, and Area/Locality are required.");
      return;
    }
    if (!/^[1-9][0-9]{5}$/.test(pincode.trim())) {
      setFormError("Please enter a valid 6-digit Indian PIN code.");
      return;
    }
    if (!city.trim() || !district.trim() || !state.trim()) {
      setFormError("City, District, and State are required.");
      return;
    }
    if (addressType === "OTHER" && !customAddressLabel.trim()) {
      setFormError("Please enter a custom label for 'Other' address type.");
      return;
    }

    const parsedLat = latitude.trim() ? Number(latitude.trim()) : null;
    const parsedLng = longitude.trim() ? Number(longitude.trim()) : null;
    if (parsedLat !== null && (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90)) {
      setFormError("Latitude must be a valid number between -90 and 90.");
      return;
    }
    if (parsedLng !== null && (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180)) {
      setFormError("Longitude must be a valid number between -180 and 180.");
      return;
    }

    setSaving(true);
    try {
      const res = await onSave(
        {
          recipientName: recipientName.trim(),
          mobileNumber: cleanPhone,
          alternateMobileNumber: alternateMobileNumber.trim()
            ? normalizeMobileNumber(alternateMobileNumber)
            : null,
          houseFlatNumber: houseFlatNumber.trim(),
          buildingName: buildingName.trim() || null,
          street: street.trim(),
          locality: locality.trim(),
          landmark: landmark.trim() || null,
          addressInstructions: addressInstructions.trim() || null,
          pincode: pincode.trim(),
          city: city.trim(),
          district: district.trim(),
          state: state.trim(),
          country: country.trim() || "India",
          latitude: parsedLat,
          longitude: parsedLng,
          addressType,
          customAddressLabel:
            addressType === "OTHER" ? customAddressLabel.trim() : null,
          isDefault,
        },
        initialAddress?.id
      );

      if (!res.success) {
        setFormError(res.error || "Failed to save delivery address.");
      } else {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2251]/45 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-[#E2E5F0] w-full max-w-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#E2E5F0] flex items-center justify-between bg-[#EDF3FF]/50">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#1E2251]" />
            <h3 className="text-base font-extrabold text-[#1E2251]">
              {initialAddress ? "Edit Delivery Address" : "Add Delivery Address"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#4A4F78] hover:text-[#1E2251] hover:bg-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6">
          {formError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FFF2F1] border border-[#FECACA] text-[#C0392B] text-xs font-medium"
            >
              {formError}
            </div>
          )}

          {/* Section A: Recipient Information */}
          <section className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#4A4F78]">
              A. Recipient Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1">
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Recipient Full Name <span className="text-[#E8473D]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g., Rohan Verma"
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Contact Mobile <span className="text-[#E8473D]">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Alternate Mobile <span className="text-[#4A4F78] font-normal">(Optional)</span>
                </label>
                <input
                  type="tel"
                  value={alternateMobileNumber}
                  onChange={(e) => setAlternateMobileNumber(e.target.value)}
                  placeholder="Optional 10-digit"
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>
            </div>
          </section>

          {/* Section B: Address Information */}
          <section className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#4A4F78]">
              B. Address Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  House / Flat / Door No. <span className="text-[#E8473D]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={houseFlatNumber}
                  onChange={(e) => setHouseFlatNumber(e.target.value)}
                  placeholder="e.g., Flat 4B, No. 18"
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Building / Apartment <span className="text-[#4A4F78] font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={buildingName}
                  onChange={(e) => setBuildingName(e.target.value)}
                  placeholder="e.g., Sunshine Residency"
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Street / Road Name <span className="text-[#E8473D]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="e.g., 2nd Cross Street"
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Area / Locality <span className="text-[#E8473D]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g., Adyar"
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Landmark <span className="text-[#4A4F78] font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g., Near Central Park Gate 2"
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Delivery Instructions <span className="text-[#4A4F78] font-normal">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  value={addressInstructions}
                  onChange={(e) => setAddressInstructions(e.target.value)}
                  placeholder="e.g., Call before delivery, leave parcel with security guard, ring doorbell"
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>
            </div>
          </section>

          {/* Section C: Location Information */}
          <section className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#4A4F78]">
              C. Location Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  PIN Code <span className="text-[#E8473D]">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => handlePincodeChange(e.target.value)}
                    placeholder="600020"
                    className="w-full px-3 py-2 pr-8 text-sm font-mono border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                  />
                  {pinLookupLoading && (
                    <Loader2 className="w-4 h-4 animate-spin text-[#1E2251] absolute right-2.5 top-1/2 -translate-y-1/2" />
                  )}
                </div>
                {pinLookupMessage && (
                  <p
                    className={`mt-1 text-[11px] flex items-center gap-1 ${
                      pinLookupMessage.type === "success"
                        ? "text-[#1FA86A]"
                        : pinLookupMessage.type === "warning"
                          ? "text-[#B45309]"
                          : "text-[#C0392B]"
                    }`}
                  >
                    {pinLookupMessage.type === "success" ? (
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3 h-3 shrink-0" />
                    )}
                    <span>{pinLookupMessage.text}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  City / Town <span className="text-[#E8473D]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Chennai"
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  District <span className="text-[#E8473D]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Chennai"
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  State <span className="text-[#E8473D]">*</span>
                </label>
                <select
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] bg-white focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                >
                  {INDIAN_STATES_AND_UTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                  {!INDIAN_STATES_AND_UTS.includes(state as (typeof INDIAN_STATES_AND_UTS)[number]) &&
                    state && <option value={state}>{state}</option>}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Country <span className="text-[#E8473D]">*</span>
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] bg-white focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                >
                  {SUPPORTED_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-2.5 py-2 text-xs border border-[#E2E5F0] rounded-xl text-[#1E2251]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                    Longitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-2.5 py-2 text-xs border border-[#E2E5F0] rounded-xl text-[#1E2251]"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section D: Address Type */}
          <section className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#4A4F78]">
              D. Address Type
            </h4>
            <div className="flex flex-wrap gap-2">
              {(["HOME", "WORK", "OTHER"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setAddressType(type)}
                  className={`px-4 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                    addressType === type
                      ? "bg-[#1E2251] text-white border-[#1E2251]"
                      : "bg-white text-[#4A4F78] border-[#E2E5F0] hover:border-[#1E2251]"
                  }`}
                >
                  {type === "HOME" ? "Home" : type === "WORK" ? "Work" : "Other"}
                </button>
              ))}
            </div>

            {addressType === "OTHER" && (
              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Custom Address Label <span className="text-[#E8473D]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customAddressLabel}
                  onChange={(e) => setCustomAddressLabel(e.target.value)}
                  placeholder="e.g., Grandma's House, Daycare"
                  className="w-full sm:w-1/2 px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C]"
                />
              </div>
            )}

            <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4 rounded border-[#E2E5F0] text-[#1E2251] focus:ring-[#FFC93C]"
              />
              <span className="text-xs font-semibold text-[#1E2251]">
                Set as default delivery address
              </span>
            </label>
          </section>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E5F0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-bold text-[#4A4F78] bg-[#EDF3FF]/60 hover:bg-[#EDF3FF] rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-xs font-bold text-[#1E2251] bg-[#FFC93C] hover:bg-[#F5B400] rounded-xl transition-colors flex items-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{initialAddress ? "Update Address" : "Save Address"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
