"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { customerCreateSchema, CustomerCreateInput } from "@/lib/validations/customer";
import { createCustomerAction, updateCustomerAction } from "@/actions/customer.actions";
import {
  User,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  Plus,
  Trash2,
  Loader2,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

interface CustomerFormProps {
  initialData?: Partial<CustomerCreateInput> & { id?: string };
  isEditing?: boolean;
}

export function CustomerForm({ initialData, isEditing = false }: CustomerFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CustomerCreateInput>({
    resolver: zodResolver(customerCreateSchema) as any,
    defaultValues: {
      fullName: initialData?.fullName || "",
      phone: initialData?.phone || "",
      whatsappNumber: initialData?.whatsappNumber || "",
      email: initialData?.email || "",
      transactionalOptIn: initialData?.transactionalOptIn ?? false,
      marketingOptIn: initialData?.marketingOptIn ?? false,
      vipCommunityJoined: initialData?.vipCommunityJoined ?? false,
      isBulkBuyer: initialData?.isBulkBuyer ?? false,
      addresses: initialData?.addresses || [
        {
          recipientName: initialData?.fullName || "",
          phone: initialData?.phone || "",
          line1: "",
          line2: "",
          city: "",
          state: "",
          pincode: "",
          isDefault: true,
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "addresses",
  });

  const onSubmit = async (values: CustomerCreateInput) => {
    try {
      setLoading(true);
      setError("");

      if (isEditing && initialData?.id) {
        const res = await updateCustomerAction(initialData.id, values);
        if (!res.success) {
          setError(res.error || "Failed to update customer");
          return;
        }
        router.push(`/customers/${initialData.id}`);
      } else {
        const res = await createCustomerAction(values);
        if (!res.success || !res.data) {
          setError(res.error || "Failed to create customer");
          return;
        }
        router.push(`/customers/${res.data.id}`);
      }
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      {/* Customer Info Card */}
      <div className="bg-card rounded-xl border border-border/60 p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-semibold flex items-center gap-1.5 text-foreground font-heading">
          <User className="w-4 h-4 text-primary" /> Primary Contact Details
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Full Name *
            </label>
            <input
              {...register("fullName")}
              type="text"
              placeholder="e.g. Priya Sharma"
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            {errors.fullName && (
              <p className="text-[11px] text-red-500 mt-1">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Phone Number (10 digits) *
            </label>
            <input
              {...register("phone")}
              type="tel"
              placeholder="e.g. 9876543210"
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            {errors.phone && (
              <p className="text-[11px] text-red-500 mt-1">{errors.phone.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              WhatsApp Number (Optional)
            </label>
            <input
              {...register("whatsappNumber")}
              type="tel"
              placeholder="Leave empty to use main phone"
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Email Address (Optional)
            </label>
            <input
              {...register("email")}
              type="email"
              placeholder="e.g. customer@example.com"
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
      </div>

      {/* WhatsApp & Marketing Consent Card */}
      <div className="bg-card rounded-xl border border-border/60 p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-semibold flex items-center gap-1.5 text-foreground font-heading">
          <ShieldCheck className="w-4 h-4 text-primary" /> Customer Consent &amp; VIP Status
        </h2>

        <div className="space-y-3">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              {...register("transactionalOptIn")}
              className="mt-0.5 rounded border-border text-primary focus:ring-primary"
            />
            <div>
              <p className="text-xs font-medium text-foreground">Transactional WhatsApp Consent</p>
              <p className="text-[11px] text-muted-foreground">
                Customer consented to receive order confirmations, tracking links, and digital receipts via WhatsApp.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              {...register("marketingOptIn")}
              className="mt-0.5 rounded border-border text-primary focus:ring-primary"
            />
            <div>
              <p className="text-xs font-medium text-foreground">Marketing &amp; Promotional Consent</p>
              <p className="text-[11px] text-muted-foreground">
                Customer consented to receive catalogue updates, seasonal launches, and discount notifications.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              {...register("vipCommunityJoined")}
              className="mt-0.5 rounded border-border text-primary focus:ring-primary"
            />
            <div>
              <p className="text-xs font-medium text-foreground flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Joined Toyque VIP Community
              </p>
              <p className="text-[11px] text-muted-foreground">
                Member of exclusive WhatsApp VIP group with early access to new toy drops and jewellery pieces.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer pt-2 border-t border-border/50">
            <input
              type="checkbox"
              {...register("isBulkBuyer")}
              className="mt-0.5 rounded border-border text-primary focus:ring-primary"
            />
            <div>
              <p className="text-xs font-medium text-foreground flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" /> Approved Bulk Buyer (Return Gifts / Wholesale)
              </p>
              <p className="text-[11px] text-muted-foreground">
                Grants this customer exclusive access to the private Bulk Buyers portal (`/bulk`) with wholesale pricing and MOQ catalog.
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* Addresses Card */}
      <div className="bg-card rounded-xl border border-border/60 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-1.5 text-foreground font-heading">
            <MapPin className="w-4 h-4 text-primary" /> Shipping Addresses
          </h2>
          <button
            type="button"
            onClick={() =>
              append({
                recipientName: "",
                phone: "",
                line1: "",
                line2: "",
                city: "",
                state: "",
                pincode: "",
                isDefault: false,
              })
            }
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Address
          </button>
        </div>

        <div className="space-y-4">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className="p-4 rounded-lg border border-border/60 bg-muted/20 space-y-3 relative"
            >
              {fields.length > 1 && (
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="absolute top-3 right-3 text-red-500 hover:text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    Recipient Name *
                  </label>
                  <input
                    {...register(`addresses.${index}.recipientName` as const)}
                    type="text"
                    className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    Delivery Phone *
                  </label>
                  <input
                    {...register(`addresses.${index}.phone` as const)}
                    type="tel"
                    className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Address Line 1 *
                </label>
                <input
                  {...register(`addresses.${index}.line1` as const)}
                  type="text"
                  placeholder="Street, Building, Flat"
                  className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    City *
                  </label>
                  <input
                    {...register(`addresses.${index}.city` as const)}
                    type="text"
                    className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    State *
                  </label>
                  <input
                    {...register(`addresses.${index}.state` as const)}
                    type="text"
                    className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    Pincode (6 digits) *
                  </label>
                  <input
                    {...register(`addresses.${index}.pincode` as const)}
                    type="text"
                    maxLength={6}
                    className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-muted"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5"
        >
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {isEditing ? "Save Changes" : "Create Customer"}
        </button>
      </div>
    </form>
  );
}
