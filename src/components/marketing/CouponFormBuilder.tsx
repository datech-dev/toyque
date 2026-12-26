"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Plus, Sparkles, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import {
  COUPON_DISCOUNT_TYPES,
  PROMOTION_TYPES,
  CONDITION_FIELDS,
  CONDITION_OPERATORS,
  type CouponConditionInput,
} from "@/lib/validations/coupon";
import { CHILD_AGE_SEGMENTS } from "@/lib/child-age";

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

interface ProductOption {
  id: string;
  name: string;
}

interface CouponFormBuilderProps {
  mode: "create" | "edit";
  couponId?: string;
  initialData?: any;
  categories: CategoryOption[];
  products: ProductOption[];
}

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 16);
}

export function CouponFormBuilder({
  mode,
  couponId,
  initialData,
  categories,
  products,
}: CouponFormBuilderProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const initTarget = (initialData?.targetingConfig as any) ?? {};

  // Basic Info
  const [name, setName] = useState(initialData?.name || "");
  const [code, setCode] = useState(initialData?.code || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [internalDescription, setInternalDescription] = useState(
    initialData?.internalDescription || ""
  );
  const [promotionType, setPromotionType] = useState(
    initialData?.promotionType || "COUPON"
  );
  const [discountType, setDiscountType] = useState(
    initialData?.discountType || "PERCENTAGE"
  );
  const [discountValue, setDiscountValue] = useState(
    String(initialData?.discountValue ?? 10)
  );
  const [status, setStatus] = useState(initialData?.status || "ACTIVE");
  const [startsAt, setStartsAt] = useState(toDateTimeLocal(initialData?.startsAt));
  const [expiresAt, setExpiresAt] = useState(toDateTimeLocal(initialData?.expiresAt));

  // Limits
  const [minOrderAmount, setMinOrderAmount] = useState(
    String(initialData?.minOrderAmount ?? 0)
  );
  const [maxDiscountAmount, setMaxDiscountAmount] = useState(
    initialData?.maxDiscountAmount ? String(initialData.maxDiscountAmount) : ""
  );
  const [minEligibleQuantity, setMinEligibleQuantity] = useState(
    initialData?.minEligibleQuantity ? String(initialData.minEligibleQuantity) : ""
  );
  const [buyQuantity, setBuyQuantity] = useState(
    initialData?.buyQuantity ? String(initialData.buyQuantity) : "2"
  );
  const [getQuantity, setGetQuantity] = useState(
    initialData?.getQuantity ? String(initialData.getQuantity) : "1"
  );
  const [usageLimit, setUsageLimit] = useState(
    initialData?.usageLimit ? String(initialData.usageLimit) : ""
  );
  const [usageLimitPerCustomer, setUsageLimitPerCustomer] = useState(
    initialData?.usageLimitPerCustomer ? String(initialData.usageLimitPerCustomer) : "1"
  );
  const [firstOrderOnly, setFirstOrderOnly] = useState(
    Boolean(initialData?.firstOrderOnly)
  );
  const [newCustomersOnly, setNewCustomersOnly] = useState(
    Boolean(initialData?.newCustomersOnly)
  );
  const [existingCustomersOnly, setExistingCustomersOnly] = useState(
    Boolean(initialData?.existingCustomersOnly)
  );

  // Stacking & Priority
  const [isStackable, setIsStackable] = useState(Boolean(initialData?.isStackable));
  const [isExclusive, setIsExclusive] = useState(Boolean(initialData?.isExclusive));
  const [priority, setPriority] = useState(String(initialData?.priority ?? 0));
  const [ruleMatchMode, setRuleMatchMode] = useState<"ALL" | "ANY">(
    initialData?.ruleMatchMode || "ALL"
  );

  // Targeting
  const [categoryIds, setCategoryIds] = useState<string[]>(
    (initialData?.categoryRules ?? [])
      .filter((r: any) => !r.isExcluded)
      .map((r: any) => r.categoryId)
  );
  const [productIds, setProductIds] = useState<string[]>(
    (initialData?.productRules ?? [])
      .filter((r: any) => !r.isExcluded)
      .map((r: any) => r.productId)
  );
  const [childAgeSegments, setChildAgeSegments] = useState<string[]>(
    initTarget.childAgeSegments ?? []
  );
  const [childBirthdayMonths, setChildBirthdayMonths] = useState<number[]>(
    initTarget.childBirthdayMonths ?? []
  );
  const [childInterestCategoryIds, setChildInterestCategoryIds] = useState<string[]>(
    initTarget.childInterestCategoryIds ?? []
  );
  const [brandsText, setBrandsText] = useState((initTarget.brands ?? []).join(", "));
  const [statesText, setStatesText] = useState((initTarget.states ?? []).join(", "));
  const [pincodesText, setPincodesText] = useState((initTarget.pincodes ?? []).join(", "));
  const [inactiveDaysMin, setInactiveDaysMin] = useState(
    initTarget.inactiveDaysMin ? String(initTarget.inactiveDaysMin) : ""
  );
  const [minPreviousOrders, setMinPreviousOrders] = useState(
    initTarget.minPreviousOrders ? String(initTarget.minPreviousOrders) : ""
  );
  const [minLifetimeValue, setMinLifetimeValue] = useState(
    initTarget.minLifetimeValue ? String(initTarget.minLifetimeValue) : ""
  );

  // Rule Builder Conditions
  const [conditions, setConditions] = useState<CouponConditionInput[]>(
    (initialData?.conditions ?? []).map((c: any) => ({
      field: c.field,
      operator: c.operator,
      value: c.valueJson,
      groupIndex: c.groupIndex ?? 0,
    }))
  );

  const toggleItem = <T,>(arr: T[], val: T, setter: (next: T[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const handleAutoGenerate = async () => {
    const res = await fetch("/api/admin/coupons/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prefix: "TOY", count: 1, length: 6 }),
    });
    const json = await res.json();
    if (res.ok && json?.data?.codes?.[0]) {
      setCode(json.data.codes[0]);
      toast.success(`Generated code ${json.data.codes[0]}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        code,
        description: description || null,
        internalDescription: internalDescription || null,
        promotionType,
        discountType,
        discountValue: Number(discountValue || 0),
        minOrderAmount: Number(minOrderAmount || 0),
        maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
        minEligibleQuantity: minEligibleQuantity ? Number(minEligibleQuantity) : null,
        buyQuantity: discountType === "BUY_X_GET_Y" ? Number(buyQuantity || 2) : null,
        getQuantity: discountType === "BUY_X_GET_Y" ? Number(getQuantity || 1) : null,
        usageLimit: usageLimit ? Number(usageLimit) : null,
        usageLimitPerCustomer: usageLimitPerCustomer
          ? Number(usageLimitPerCustomer)
          : null,
        firstOrderOnly,
        newCustomersOnly,
        existingCustomersOnly,
        startsAt: startsAt ? new Date(startsAt).toISOString() : null,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        status,
        isActive: status === "ACTIVE",
        isStackable,
        isExclusive,
        priority: Number(priority || 0),
        ruleMatchMode,
        categoryIds,
        productIds,
        conditions,
        targetingConfig: {
          childAgeSegments,
          childBirthdayMonths,
          childInterestCategoryIds,
          brands: brandsText
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean),
          states: statesText
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean),
          pincodes: pincodesText
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean),
          inactiveDaysMin: inactiveDaysMin ? Number(inactiveDaysMin) : null,
          minPreviousOrders: minPreviousOrders ? Number(minPreviousOrders) : null,
          minLifetimeValue: minLifetimeValue ? Number(minLifetimeValue) : null,
        },
      };

      const url =
        mode === "edit" && couponId
          ? `/api/admin/coupons/${couponId}`
          : "/api/admin/coupons";
      const method = mode === "edit" ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || json?.error || "Could not save coupon.");
        return;
      }

      toast.success(
        mode === "edit" ? "Coupon updated!" : `Coupon ${json.data.code} created!`
      );
      router.push("/marketing/coupons");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-12">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/marketing/coupons"
            className="p-2 rounded-xl bg-white border border-[#EAE4DC] text-slate-600 hover:text-[#202321]"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[#202321]">
              {mode === "edit" ? `Edit Coupon (${initialData?.code})` : "Create New Coupon / Promotion"}
            </h1>
            <p className="text-xs text-slate-500">
              Configure discount rules, customer &amp; child-profile targeting, limits, and stacking.
            </p>
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#202321] text-white text-xs font-bold hover:bg-black disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{mode === "edit" ? "Save Changes" : "Create Coupon"}</span>
        </button>
      </div>

      {/* A. Basic Information */}
      <div className="bg-white rounded-2xl border border-[#EAE4DC] p-6 space-y-4">
        <h2 className="text-sm font-bold text-[#202321] border-b border-[#EAE4DC] pb-2">
          A. Basic Information
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[#202321] mb-1">Coupon Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Welcome 10% Off"
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#202321] mb-1">Coupon Code *</label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="TOYQUE10"
                className="flex-1 px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] font-mono uppercase"
              />
              <button
                type="button"
                onClick={handleAutoGenerate}
                className="px-3 py-2 rounded-xl bg-[#F7F2E7] border border-[#EAE4DC] text-[#B38B45] font-bold hover:bg-[#efe6d2] cursor-pointer"
                title="Auto-generate unique code"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div>
            <label className="block font-semibold text-[#202321] mb-1">Promotion Type</label>
            <select
              value={promotionType}
              onChange={(e) => setPromotionType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]"
            >
              {PROMOTION_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#202321] mb-1">Discount Type</label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]"
            >
              {COUPON_DISCOUNT_TYPES.map((t) => (
                <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#202321] mb-1">
              Discount Value {discountType === "PERCENTAGE" ? "(%)" : "(₹ / %)"}
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#202321] mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="PAUSED">PAUSED</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#202321] mb-1">Start Date &amp; Time</label>
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#202321] mb-1">Expiry Date &amp; Time</label>
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]"
            />
          </div>
          <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-[#202321] mb-1">Customer-Facing Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Save 10% on orders above ₹499"
                className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#202321] mb-1">Internal Admin Note</label>
              <input
                type="text"
                value={internalDescription}
                onChange={(e) => setInternalDescription(e.target.value)}
                placeholder="Internal campaign reference"
                className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* B. Limits & Stacking */}
      <div className="bg-white rounded-2xl border border-[#EAE4DC] p-6 space-y-4">
        <h2 className="text-sm font-bold text-[#202321] border-b border-[#EAE4DC] pb-2">
          B. Discount Limits, Buy X Get Y &amp; Stacking
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Min Cart Value (₹)</label>
            <input type="number" min="0" value={minOrderAmount} onChange={(e) => setMinOrderAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Max Discount Cap (₹)</label>
            <input type="number" min="0" value={maxDiscountAmount} onChange={(e) => setMaxDiscountAmount(e.target.value)} placeholder="Unlimited" className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Total Usage Limit</label>
            <input type="number" min="1" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="Unlimited" className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Limit Per Customer</label>
            <input type="number" min="1" value={usageLimitPerCustomer} onChange={(e) => setUsageLimitPerCustomer(e.target.value)} placeholder="1" className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Min Eligible Qty</label>
            <input type="number" min="1" value={minEligibleQuantity} onChange={(e) => setMinEligibleQuantity(e.target.value)} placeholder="Any" className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Priority (higher wins)</label>
            <input type="number" value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
          </div>
          {discountType === "BUY_X_GET_Y" && (
            <>
              <div>
                <label className="block font-semibold mb-1">Buy Quantity (X)</label>
                <input type="number" min="1" value={buyQuantity} onChange={(e) => setBuyQuantity(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Get Free Qty (Y)</label>
                <input type="number" min="1" value={getQuantity} onChange={(e) => setGetQuantity(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
              </div>
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-5 pt-2 text-xs font-medium text-[#202321]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={firstOrderOnly} onChange={(e) => setFirstOrderOnly(e.target.checked)} />
            First order only
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={newCustomersOnly} onChange={(e) => setNewCustomersOnly(e.target.checked)} />
            New customers only
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={existingCustomersOnly} onChange={(e) => setExistingCustomersOnly(e.target.checked)} />
            Existing customers only
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={isStackable} onChange={(e) => setIsStackable(e.target.checked)} />
            Stackable
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={isExclusive} onChange={(e) => setIsExclusive(e.target.checked)} />
            Exclusive promotion
          </label>
        </div>
      </div>

      {/* C. Targeting (Product, Category, Child Profile, Location) */}
      <div className="bg-white rounded-2xl border border-[#EAE4DC] p-6 space-y-5 text-xs">
        <h2 className="text-sm font-bold text-[#202321] border-b border-[#EAE4DC] pb-2">
          C. Eligibility &amp; Targeting (Product, Child Profile, Order History &amp; Location)
        </h2>

        <div>
          <label className="block font-semibold mb-1.5">Eligible Categories (leave blank for all)</label>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleItem(categoryIds, cat.id, setCategoryIds)}
                className={`px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                  categoryIds.includes(cat.id)
                    ? "bg-[#202321] text-white border-[#202321]"
                    : "bg-[#FAF8F5] text-slate-600 border-[#EAE4DC]"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block font-semibold mb-1.5">Specific Products (optional)</label>
          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]/50">
            {products.map((prod) => (
              <button
                key={prod.id}
                type="button"
                onClick={() => toggleItem(productIds, prod.id, setProductIds)}
                className={`px-2.5 py-1 rounded-full border font-medium cursor-pointer ${
                  productIds.includes(prod.id)
                    ? "bg-[#B38B45] text-white border-[#B38B45]"
                    : "bg-white text-slate-600 border-[#EAE4DC]"
                }`}
              >
                {prod.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1.5">Child Age Segments (My Little Ones)</label>
            <div className="flex flex-wrap gap-1.5">
              {CHILD_AGE_SEGMENTS.map((seg) => (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => toggleItem(childAgeSegments, seg.key, setChildAgeSegments)}
                  className={`px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                    childAgeSegments.includes(seg.key)
                      ? "bg-[#1E2251] text-white border-[#1E2251]"
                      : "bg-[#FAF8F5] text-slate-600 border-[#EAE4DC]"
                  }`}
                >
                  {seg.label} ({seg.rangeLabel})
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1.5">Child Birthday Months</label>
            <div className="flex flex-wrap gap-1.5">
              {MONTH_NAMES.map((m, idx) => {
                const monthNum = idx + 1;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleItem(childBirthdayMonths, monthNum, setChildBirthdayMonths)}
                    className={`px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                      childBirthdayMonths.includes(monthNum)
                        ? "bg-[#FFC93C] text-[#1E2251] border-[#F5B400]"
                        : "bg-[#FAF8F5] text-slate-600 border-[#EAE4DC]"
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <label className="block font-semibold mb-1.5">Child Interest Categories</label>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleItem(childInterestCategoryIds, cat.id, setChildInterestCategoryIds)}
                className={`px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                  childInterestCategoryIds.includes(cat.id)
                    ? "bg-emerald-700 text-white border-emerald-700"
                    : "bg-[#FAF8F5] text-slate-600 border-[#EAE4DC]"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold mb-1">Min Previous Orders</label>
            <input type="number" min="0" value={minPreviousOrders} onChange={(e) => setMinPreviousOrders(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Min Lifetime Spend (₹)</label>
            <input type="number" min="0" value={minLifetimeValue} onChange={(e) => setMinLifetimeValue(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Inactive Days (Win-Back)</label>
            <input type="number" min="1" value={inactiveDaysMin} onChange={(e) => setInactiveDaysMin(e.target.value)} placeholder="e.g., 60 or 90" className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Brands (comma-separated)</label>
            <input type="text" value={brandsText} onChange={(e) => setBrandsText(e.target.value)} placeholder="Toyque, WoodenCraft" className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Delivery States (comma-separated)</label>
            <input type="text" value={statesText} onChange={(e) => setStatesText(e.target.value)} placeholder="Tamil Nadu, Karnataka" className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
          </div>
          <div>
            <label className="block font-semibold mb-1">PIN Codes (comma-separated)</label>
            <input type="text" value={pincodesText} onChange={(e) => setPincodesText(e.target.value)} placeholder="600001, 560001" className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5]" />
          </div>
        </div>
      </div>

      {/* D. Visual AND/OR Rule Builder */}
      <div className="bg-white rounded-2xl border border-[#EAE4DC] p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-[#EAE4DC] pb-2">
          <div>
            <h2 className="text-sm font-bold text-[#202321]">D. Structured Rule Builder (AND / OR)</h2>
            <p className="text-[11px] text-slate-500">
              Validated server-side rules — never executes arbitrary code or SQL.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={ruleMatchMode}
              onChange={(e) => setRuleMatchMode(e.target.value as "ALL" | "ANY")}
              className="px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5] font-bold"
            >
              <option value="ALL">Match ALL (AND)</option>
              <option value="ANY">Match ANY (OR)</option>
            </select>
            <button
              type="button"
              onClick={() =>
                setConditions((prev) => [
                  ...prev,
                  { field: "cart_subtotal", operator: "GTE", value: "799", groupIndex: 0 },
                ])
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#202321] text-white font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Rule
            </button>
          </div>
        </div>

        {conditions.length === 0 ? (
          <p className="text-slate-500 italic">No extra custom rules added.</p>
        ) : (
          <div className="space-y-2">
            {conditions.map((cond, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-[#FAF8F5] p-2.5 rounded-xl border border-[#EAE4DC]">
                <select
                  value={cond.field}
                  onChange={(e) =>
                    setConditions((prev) =>
                      prev.map((c, i) => (i === idx ? { ...c, field: e.target.value as CouponConditionInput["field"] } : c))
                    )
                  }
                  className="md:col-span-4 px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-white"
                >
                  {CONDITION_FIELDS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
                <select
                  value={cond.operator}
                  onChange={(e) =>
                    setConditions((prev) =>
                      prev.map((c, i) => (i === idx ? { ...c, operator: e.target.value as CouponConditionInput["operator"] } : c))
                    )
                  }
                  className="md:col-span-3 px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-white"
                >
                  {CONDITION_OPERATORS.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={Array.isArray(cond.value) ? cond.value.join(",") : String(cond.value)}
                  onChange={(e) =>
                    setConditions((prev) =>
                      prev.map((c, i) => (i === idx ? { ...c, value: e.target.value } : c))
                    )
                  }
                  className="md:col-span-4 px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-white"
                />
                <button
                  type="button"
                  onClick={() => setConditions((prev) => prev.filter((_, i) => i !== idx))}
                  className="md:col-span-1 p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg justify-self-end cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </form>
  );
}
