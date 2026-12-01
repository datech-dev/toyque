"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Barcode,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  Banknote,
  QrCode,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Printer,
  RotateCcw,
  User,
  Phone,
  Volume2,
  VolumeX,
  Tag,
  Receipt,
  Store,
  Camera,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { lookupBarcodeAction } from "@/actions/barcode.actions";
import { processPosSaleAction } from "@/actions/pos.actions";
import { RuhaAuraBill, BillData } from "@/components/billing/ruha-aura-bill";
import { CameraBarcodeScanner } from "./camera-barcode-scanner";
import { ManualProductSearchModal } from "./manual-product-search-modal";

interface PosCartItem {
  variantId: string;
  sku: string;
  barcode: string | null;
  productName: string;
  variantName: string;
  unitPrice: number;
  availableQuantity: number;
  quantity: number;
  discount: number; // per-item discount in ₹
}

interface ScanAlert {
  type: "error" | "warning" | "success";
  title: string;
  message: string;
}

export function PosTerminal() {
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [customerPhone, setCustomerPhone] = useState("");
  const [verbalWhatsappOptIn, setVerbalWhatsappOptIn] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"POS_CASH" | "UPI_QR" | "CARD">("POS_CASH");
  const [billDiscountAmount, setBillDiscountAmount] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [completedBill, setCompletedBill] = useState<BillData | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [scanAlert, setScanAlert] = useState<ScanAlert | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    barcodeInputRef.current?.focus();
  }, [completedBill]);

  const playBeep = (isSuccess: boolean) => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (isSuccess) {
        osc.frequency.setValueAtTime(880, audioCtx.currentTime); // High pitch A5
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
      } else {
        osc.frequency.setValueAtTime(220, audioCtx.currentTime); // Low buzz A3
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
      }
    } catch {
      // AudioContext unavailable
    }
  };

  /**
   * Unified helper to add a verified product variant to the current bill.
   * Shared by hardware scanner, camera scanner, and manual search.
   */
  const addVariantToCart = (variant: {
    variantId: string;
    sku: string;
    barcode: string | null;
    productName: string;
    variantName: string;
    unitPrice: number;
    availableQuantity: number;
  }): boolean => {
    // 1. Stock verification
    if (variant.availableQuantity <= 0) {
      playBeep(false);
      setScanAlert({
        type: "error",
        title: "Insufficient Stock",
        message: `"${variant.productName} (${variant.sku})" is Out of Stock (0 available).`,
      });
      toast.error(`Out of stock: ${variant.sku}`);
      return false;
    }

    // 2. Check if already in cart -> increment quantity
    const existingItem = cart.find((i) => i.variantId === variant.variantId);
    if (existingItem) {
      if (existingItem.quantity + 1 > variant.availableQuantity) {
        playBeep(false);
        setScanAlert({
          type: "warning",
          title: "Stock Limit Reached",
          message: `Cannot add more units. Available stock limit for "${variant.productName}" is ${variant.availableQuantity}.`,
        });
        toast.warning(`Maximum available stock (${variant.availableQuantity}) reached for ${variant.sku}`);
        return false;
      }

      setCart((prev) =>
        prev.map((i) =>
          i.variantId === variant.variantId ? { ...i, quantity: i.quantity + 1 } : i
        )
      );
      playBeep(true);
      setScanAlert({
        type: "success",
        title: "Quantity Increased",
        message: `Added another unit of "${variant.productName}" (Current Qty: ${existingItem.quantity + 1}).`,
      });
      toast.success(`Updated ${variant.productName} (${existingItem.quantity + 1}x)`);
      return true;
    }

    // 3. New item -> add to bill with quantity 1
    setCart((prev) => [
      ...prev,
      {
        variantId: variant.variantId,
        sku: variant.sku,
        barcode: variant.barcode,
        productName: variant.productName,
        variantName: variant.variantName,
        unitPrice: Number(variant.unitPrice),
        availableQuantity: variant.availableQuantity,
        quantity: 1,
        discount: 0,
      },
    ]);
    playBeep(true);
    setScanAlert({
      type: "success",
      title: "Item Added",
      message: `Added "${variant.productName} (${variant.sku})" at ₹${Number(variant.unitPrice).toFixed(2)}.`,
    });
    toast.success(`Added ${variant.productName}`);
    return true;
  };

  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = barcodeInput.trim();
    if (!cleanCode) return;

    try {
      const variant = await lookupBarcodeAction(cleanCode);
      if (!variant) {
        playBeep(false);
        setScanAlert({
          type: "error",
          title: "Unknown Barcode or SKU",
          message: `No product variant matches code "${cleanCode}". Please verify label or search catalogue.`,
        });
        toast.error(`Unknown barcode or SKU: ${cleanCode}`);
        setBarcodeInput("");
        return;
      }

      addVariantToCart({
        variantId: variant.variantId,
        sku: variant.sku,
        barcode: variant.barcode,
        productName: variant.productName,
        variantName: variant.variantName,
        unitPrice: Number(variant.sellingPrice),
        availableQuantity: variant.availableQuantity,
      });

      setBarcodeInput("");
      barcodeInputRef.current?.focus();
    } catch {
      playBeep(false);
      setScanAlert({
        type: "error",
        title: "Scan Lookup Failed",
        message: "Failed to connect to catalogue. Please check network connection.",
      });
      toast.error("Error looking up barcode.");
    }
  };

  /**
   * Device-camera scanning callback.
   * Debounced and single-scan locked by CameraBarcodeScanner.
   */
  const handleCameraBarcodeDetected = async (code: string): Promise<boolean> => {
    try {
      const variant = await lookupBarcodeAction(code);
      if (!variant) {
        playBeep(false);
        setScanAlert({
          type: "error",
          title: "Camera Scan: Unknown Barcode",
          message: `No catalog item matches code "${code}".`,
        });
        toast.error(`Unknown barcode: ${code}`);
        return false;
      }

      return addVariantToCart({
        variantId: variant.variantId,
        sku: variant.sku,
        barcode: variant.barcode,
        productName: variant.productName,
        variantName: variant.variantName,
        unitPrice: Number(variant.sellingPrice),
        availableQuantity: variant.availableQuantity,
      });
    } catch {
      playBeep(false);
      return false;
    }
  };

  const updateQuantity = (variantId: string, newQty: number) => {
    const item = cart.find((i) => i.variantId === variantId);
    if (!item) return;

    if (newQty <= 0) {
      removeItem(variantId);
      return;
    }

    if (newQty > item.availableQuantity) {
      toast.warning(`Only ${item.availableQuantity} units available for ${item.sku}.`);
      setScanAlert({
        type: "warning",
        title: "Stock Limit Exceeded",
        message: `Only ${item.availableQuantity} units in stock. Capped quantity to available stock.`,
      });
      newQty = item.availableQuantity;
    }

    setCart((prev) =>
      prev.map((i) => (i.variantId === variantId ? { ...i, quantity: newQty } : i))
    );
  };

  const updateItemDiscount = (variantId: string, discount: number) => {
    const cleanDiscount = Math.max(0, discount);
    setCart((prev) =>
      prev.map((i) => (i.variantId === variantId ? { ...i, discount: cleanDiscount } : i))
    );
  };

  const removeItem = (variantId: string) => {
    const item = cart.find((i) => i.variantId === variantId);
    setCart((prev) => prev.filter((i) => i.variantId !== variantId));
    if (item) {
      toast.info(`Removed ${item.productName}`);
    }
  };

  // Calculations
  const itemsSubtotal = cart.reduce(
    (acc, item) => acc + (item.unitPrice - (item.discount || 0)) * item.quantity,
    0
  );
  const totalItemDiscounts = cart.reduce((acc, item) => acc + item.discount * item.quantity, 0);
  const totalDiscounts = totalItemDiscounts + (billDiscountAmount || 0);
  const grandTotal = Math.max(0, itemsSubtotal - (billDiscountAmount || 0));

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error("Cart is empty. Please scan at least one product.");
      return;
    }

    if (isProcessing) return;

    setIsProcessing(true);
    setScanAlert(null);

    // Client idempotency key to prevent double checkout from rapid clicks
    const idempotencyKey = `pos_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    try {
      const result = await processPosSaleAction({
        items: cart.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        paymentMethod,
        customerName: customerName.trim() || "Walk-in Customer",
        customerPhone: customerPhone.trim() || "0000000000",
        verbalWhatsappOptIn,
        discountAmount: Number(totalDiscounts) || 0,
        idempotencyKey,
      });

      if (!result.success || !result.data) {
        playBeep(false);
        setScanAlert({
          type: "error",
          title: "Sale Processing Failed",
          message: result.error || "Could not complete transaction. Please try again.",
        });
        toast.error(result.error || "Failed to process sale.");
        setIsProcessing(false);
        return;
      }

      playBeep(true);
      toast.success(`Sale completed! Invoice #${result.data.orderNumber}`);

      const billItems = result.data.items.map((it: any) => ({
        id: it.id,
        productName: it.variant?.product?.name || "Product",
        variantName: it.variant?.variantName || "Standard",
        sku: it.variant?.sku || "",
        barcode: it.variant?.barcode,
        quantity: it.quantity,
        unitPrice: Number(it.sellingPriceSnapshot),
        totalPrice: Number(it.sellingPriceSnapshot) * it.quantity,
      }));

      const primaryPayment = result.data.payments?.[0];

      const billData: BillData = {
        orderNumber: result.data.orderNumber,
        createdAt: result.data.createdAt || new Date(),
        customerName: result.data.shippingName || customerName,
        customerPhone: result.data.shippingPhone || customerPhone,
        shippingAddress: "Store Counter Purchase",
        channel: "POS_STORE",
        paymentMethod,
        paymentNumber: primaryPayment?.paymentNumber || `RA-PAY-${result.data.orderNumber.replace("RA-POS-", "POS-")}`,
        subtotal: Number(result.data.subtotalAmount),
        discount: Number(result.data.discountAmount),
        shipping: 0,
        total: Number(result.data.totalAmount),
        items: billItems,
      };

      setCompletedBill(billData);
      setCart([]);
      setBillDiscountAmount(0);
    } catch (err: any) {
      playBeep(false);
      setScanAlert({
        type: "error",
        title: "Transaction Error",
        message: err?.message || "An unexpected system error occurred during checkout.",
      });
      toast.error("Checkout encountered an error.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col space-y-3 sm:space-y-3.5 min-h-0">
      {/* 1. Header: "POS Billing" heading + Audio Feedback Toggle beside it */}
      <div className="shrink-0 flex items-center justify-between gap-3 pb-2 border-b border-[#EAE4DC]/60">
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#202321] font-heading flex items-center gap-2">
            POS Billing
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
              Live Register
            </span>
          </h1>
        </div>

        {/* Audio Feedback Toggle beside heading */}
        <button
          type="button"
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#EAE4DC] text-xs font-medium text-slate-600 hover:text-[#202321] hover:bg-[#FAF8F5] bg-white transition-colors shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]"
          title={soundEnabled ? "Mute audio beeps" : "Enable audio beeps"}
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-slate-400" />
          )}
          <span className="text-xs">Audio Feedback: {soundEnabled ? "On" : "Muted"}</span>
        </button>
      </div>

      {/* 2. Compact Barcode & Camera Toolbar */}
      <div className="shrink-0 bg-white border border-[#EAE4DC] rounded-xl p-2 sm:p-2.5 shadow-2xs">
        <div className="flex flex-col sm:flex-row gap-2 items-center">
          {/* Hardware Barcode Scanner & Keyboard Input */}
          <form onSubmit={handleBarcodeSubmit} className="flex-1 w-full flex gap-1.5 sm:gap-2">
            <div className="relative flex-1">
              <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B38B45]" />
              <input
                ref={barcodeInputRef}
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Scan barcode (USB/BT) or type SKU and press Enter..."
                className="w-full pl-9 pr-3 py-1.5 sm:py-2 text-xs sm:text-sm font-mono rounded-lg border border-[#EAE4DC] bg-[#FAF8F5] text-[#202321] placeholder:text-slate-400 focus:bg-white focus:border-[#B38B45] focus:outline-none transition-colors"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 sm:px-4 py-1.5 sm:py-2 bg-[#202321] hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]"
            >
              <Barcode className="w-3.5 h-3.5 text-[#B38B45]" />
              <span>Add</span>
            </button>
          </form>

          {/* Camera Scanning & Manual Catalog Search Actions */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => setIsCameraOpen(true)}
              className="flex-1 sm:flex-initial px-3 py-1.5 sm:py-2 bg-white hover:bg-[#FAF8F5] text-[#202321] border border-[#EAE4DC] text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]"
              title="Open device camera to scan barcode"
            >
              <Camera className="w-3.5 h-3.5 text-[#B38B45]" />
              <span>Scan with Camera</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSearchModalOpen(true)}
              className="flex-1 sm:flex-initial px-3 py-1.5 sm:py-2 bg-white hover:bg-[#FAF8F5] text-[#202321] border border-[#EAE4DC] text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]"
              title="Search and select from catalog"
            >
              <Search className="w-3.5 h-3.5 text-slate-500" />
              <span>Search Catalog</span>
            </button>
          </div>
        </div>

        {/* Scan Status Alert Banner */}
        {scanAlert && (
          <div
            className={`mt-2 p-2 sm:p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2.5 transition-all animate-fade-in ${
              scanAlert.type === "error"
                ? "bg-rose-50 border-rose-200 text-rose-900"
                : scanAlert.type === "warning"
                ? "bg-amber-50 border-amber-200 text-amber-900"
                : "bg-emerald-50 border-emerald-200 text-emerald-900"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {scanAlert.type === "error" ? (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              ) : scanAlert.type === "warning" ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <span className="truncate">
                <strong className="font-semibold">{scanAlert.title}:</strong> {scanAlert.message}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setScanAlert(null)}
              className="text-[11px] font-medium underline opacity-70 hover:opacity-100 shrink-0 ml-2"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Main Terminal Grid: Cart Table & Checkout Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left 2 Cols: Cart Table */}
        <div className="lg:col-span-2 bg-white border border-[#EAE4DC] rounded-2xl p-4 sm:p-4.5 shadow-xs flex flex-col justify-between min-h-[380px]">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-[#EAE4DC]/60">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#B38B45]" />
                <h2 className="text-sm font-bold font-heading text-[#202321]">
                  Current Bill Items
                </h2>
              </div>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#FAF8F5] text-[#202321] font-semibold border border-[#EAE4DC]">
                {cart.reduce((sum, i) => sum + i.quantity, 0)} Units ({cart.length} SKUs)
              </span>
            </div>

            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 sm:py-14 text-center">
                <div className="w-12 h-12 rounded-full bg-[#FAF8F5] border border-[#EAE4DC] flex items-center justify-center text-slate-400 mb-2.5">
                  <Barcode className="w-6 h-6 stroke-[1.5]" />
                </div>
                <p className="text-xs font-semibold text-[#202321]">Register is ready for scanning</p>
                <p className="text-[11px] text-slate-500 max-w-sm mt-0.5">
                  Scan any Ruha Aura barcode or enter an SKU. Items and server prices add automatically.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto mt-2 max-h-[380px] overflow-y-auto scrollbar-thin">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F5] text-slate-500 uppercase font-semibold border-b border-[#EAE4DC]/60 sticky top-0 text-[10px]">
                    <tr>
                      <th className="py-2 px-3">Product &amp; Variant</th>
                      <th className="py-2 px-2">SKU / Code</th>
                      <th className="py-2 px-2 text-right">Unit Price</th>
                      <th className="py-2 px-2 text-center">Quantity</th>
                      <th className="py-2 px-2 text-right">Discount (₹)</th>
                      <th className="py-2 px-3 text-right">Total</th>
                      <th className="py-2 px-2 w-8 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE4DC]/60">
                    {cart.map((item) => {
                      const itemEffectivePrice = Math.max(0, item.unitPrice - (item.discount || 0));
                      const itemTotal = itemEffectivePrice * item.quantity;

                      return (
                        <tr key={item.variantId} className="hover:bg-[#FAF8F5]/80 transition-colors">
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-[#202321] block truncate max-w-[180px]">
                              {item.productName}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {item.variantName}
                            </span>
                          </td>

                          <td className="py-2.5 px-2 font-mono text-[11px] text-slate-500">
                            <span>{item.sku}</span>
                            {item.barcode && item.barcode !== item.sku && (
                              <span className="block text-[9px] text-slate-400">
                                {item.barcode}
                              </span>
                            )}
                          </td>

                          <td className="py-2.5 px-2 text-right font-mono font-semibold text-[#202321]">
                            ₹{item.unitPrice.toFixed(2)}
                          </td>

                          <td className="py-2.5 px-2">
                            <div className="flex items-center justify-center gap-1">
                              <div className="flex items-center border border-[#EAE4DC] rounded-lg bg-[#FAF8F5]">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                                  className="p-1 hover:bg-slate-200/60 text-slate-600 hover:text-[#202321] transition-colors"
                                  title="Decrease quantity"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <input
                                  type="number"
                                  min={1}
                                  max={item.availableQuantity}
                                  value={item.quantity}
                                  onChange={(e) => {
                                    const val = parseInt(e.target.value, 10);
                                    if (!isNaN(val)) updateQuantity(item.variantId, val);
                                  }}
                                  className="w-9 text-center text-xs font-bold font-mono bg-transparent border-0 outline-none p-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                                  disabled={item.quantity >= item.availableQuantity}
                                  className="p-1 hover:bg-slate-200/60 text-slate-600 hover:text-[#202321] transition-colors disabled:opacity-30"
                                  title="Increase quantity"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            <span className="block text-center text-[9px] text-slate-400 mt-0.5">
                              max {item.availableQuantity}
                            </span>
                          </td>

                          <td className="py-2.5 px-2 text-right">
                            <input
                              type="number"
                              min={0}
                              max={item.unitPrice}
                              value={item.discount || ""}
                              onChange={(e) =>
                                updateItemDiscount(item.variantId, parseFloat(e.target.value) || 0)
                              }
                              placeholder="0"
                              className="w-14 px-1.5 py-0.5 text-right text-xs font-mono bg-white border border-[#EAE4DC] rounded-md outline-none focus:border-[#B38B45]"
                            />
                          </td>

                          <td className="py-2.5 px-3 text-right font-mono font-bold text-[#202321]">
                            ₹{itemTotal.toFixed(2)}
                          </td>

                          <td className="py-2.5 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeItem(item.variantId)}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {cart.length > 0 && (
            <div className="pt-2.5 border-t border-[#EAE4DC]/60 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-slate-500 hover:text-rose-600 transition-colors flex items-center gap-1.5 text-xs"
              >
                <RotateCcw className="w-3 h-3" />
                Clear Register
              </button>
              <div className="text-right">
                <span className="text-slate-500 text-xs">Items Subtotal: </span>
                <span className="text-sm font-bold font-mono text-[#202321]">
                  ₹{itemsSubtotal.toFixed(2)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Customer Details & Payment Tender */}
        <div className="bg-white border border-[#EAE4DC] rounded-2xl p-4 sm:p-4.5 shadow-xs space-y-3.5">
          <h3 className="text-sm font-bold font-heading text-[#202321] border-b border-[#EAE4DC]/60 pb-2 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#B38B45]" />
            <span>Tender &amp; Customer Details</span>
          </h3>

          {/* Customer Inputs */}
          <div className="space-y-2">
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block mb-1">
                Customer Name
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Walk-in Customer"
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#EAE4DC] bg-[#FAF8F5] focus:bg-white focus:border-[#B38B45] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block mb-1">
                Phone Number (WhatsApp Bill)
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#EAE4DC] bg-[#FAF8F5] focus:bg-white focus:border-[#B38B45] focus:outline-none font-mono transition-colors"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-600 hover:text-[#202321] pt-0.5">
              <input
                type="checkbox"
                checked={verbalWhatsappOptIn}
                onChange={(e) => setVerbalWhatsappOptIn(e.target.checked)}
                className="rounded border-[#EAE4DC] text-[#202321] focus:ring-[#B38B45]"
              />
              <span>Send digital receipt to customer on WhatsApp</span>
            </label>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-1.5 pt-2 border-t border-[#EAE4DC]/60">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">
              Payment Tender
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("POS_CASH")}
                className={`py-2 px-2 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all ${
                  paymentMethod === "POS_CASH"
                    ? "border-[#B38B45] bg-[#FAF4E7] text-[#202321] shadow-2xs font-bold"
                    : "border-[#EAE4DC] hover:bg-[#FAF8F5] text-slate-600 bg-white"
                }`}
              >
                <Banknote className="w-4 h-4 text-emerald-700" />
                <span>Cash</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("UPI_QR")}
                className={`py-2 px-2 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all ${
                  paymentMethod === "UPI_QR"
                    ? "border-[#B38B45] bg-[#FAF4E7] text-[#202321] shadow-2xs font-bold"
                    : "border-[#EAE4DC] hover:bg-[#FAF8F5] text-slate-600 bg-white"
                }`}
              >
                <QrCode className="w-4 h-4 text-blue-700" />
                <span>UPI / QR</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("CARD")}
                className={`py-2 px-2 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all ${
                  paymentMethod === "CARD"
                    ? "border-[#B38B45] bg-[#FAF4E7] text-[#202321] shadow-2xs font-bold"
                    : "border-[#EAE4DC] hover:bg-[#FAF8F5] text-slate-600 bg-white"
                }`}
              >
                <CreditCard className="w-4 h-4 text-amber-700" />
                <span>Card POS</span>
              </button>
            </div>

            {/* Customer Scan-to-Pay UPI QR Code */}
            {paymentMethod === "UPI_QR" && (
              <div className="mt-2.5 p-2.5 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC] flex items-center gap-3 animate-fade-in">
                <div className="w-16 h-16 bg-white p-1 rounded-lg border border-[#EAE4DC] flex items-center justify-center shrink-0 shadow-2xs">
                  <QrCode className="w-14 h-14 text-[#202321]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-200">
                      Customer Scan to Pay
                    </span>
                  </div>
                  <p className="text-xs font-mono font-bold text-[#202321] mt-0.5 truncate">
                    ruhaaura@icici
                  </p>
                  <p className="text-[10px] text-slate-500 leading-tight mt-0.5">
                    Scan with PhonePe, GPay, Paytm, or BHIM to pay ₹{grandTotal.toFixed(2)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Bill-level Discount & Financial Breakdown */}
          <div className="space-y-1.5 pt-2 border-t border-[#EAE4DC]/60 text-xs">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-medium text-slate-600 flex items-center gap-1">
                <Tag className="w-3 h-3 text-[#B38B45]" />
                Additional Bill Discount (₹)
              </label>
              <input
                type="number"
                min="0"
                value={billDiscountAmount || ""}
                onChange={(e) => setBillDiscountAmount(parseFloat(e.target.value) || 0)}
                placeholder="0"
                className="w-16 text-right py-0.5 px-1.5 text-xs rounded border border-[#EAE4DC] bg-[#FAF8F5] focus:bg-white focus:border-[#B38B45] focus:outline-none font-mono"
              />
            </div>

            <div className="flex items-center justify-between text-slate-500 text-[11px]">
              <span>Gross Subtotal:</span>
              <span className="font-mono">₹{itemsSubtotal.toFixed(2)}</span>
            </div>

            {totalDiscounts > 0 && (
              <div className="flex items-center justify-between text-emerald-700 font-medium text-[11px]">
                <span>Total Savings / Discount:</span>
                <span className="font-mono">-₹{totalDiscounts.toFixed(2)}</span>
              </div>
            )}

            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>GST (Inclusive @ 18%):</span>
              <span className="font-mono">₹{((grandTotal * 0.18) / 1.18).toFixed(2)}</span>
            </div>

            <div className="flex items-center justify-between text-sm font-bold text-[#202321] pt-1.5 border-t border-[#EAE4DC]/60">
              <span>Net Payable:</span>
              <span className="font-mono text-[#202321] text-lg font-bold">₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Checkout Button */}
          <button
            type="button"
            onClick={handleCheckout}
            disabled={isProcessing || cart.length === 0}
            className="w-full py-2.5 sm:py-3 bg-[#202321] hover:bg-slate-800 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]"
          >
            {isProcessing ? (
              <span>Completing &amp; Printing Bill...</span>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#B38B45]" />
                <span>Complete Sale (₹{grandTotal.toFixed(2)})</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Completed Sale Official Bill Modal */}
      {completedBill && (
        <div className="fixed inset-0 bg-black/60 z-50 overflow-y-auto flex items-center justify-center p-4 backdrop-blur-2xs animate-fade-in">
          <div className="bg-white border border-[#EAE4DC] w-full max-w-4xl rounded-2xl shadow-2xl p-6 overflow-hidden my-8 animate-slide-up-fade">
            <div className="flex items-center justify-between pb-4 border-b border-[#EAE4DC]/60 mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="font-heading font-bold text-base text-[#202321]">
                    Sale Completed — Receipt Ready
                  </h3>
                  <p className="text-xs text-slate-500">
                    Inventory deducted and transaction recorded under Invoice #{completedBill.orderNumber}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCompletedBill(null)}
                className="px-3.5 py-1.5 bg-[#202321] hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                + Start New Sale
              </button>
            </div>

            <RuhaAuraBill
              bill={completedBill}
              onClose={() => setCompletedBill(null)}
            />
          </div>
        </div>
      )}

      {/* Camera Barcode Scanner Modal */}
      <CameraBarcodeScanner
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onBarcodeDetected={handleCameraBarcodeDetected}
      />

      {/* Manual Product Search Modal */}
      <ManualProductSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelectVariant={(v) => addVariantToCart(v)}
      />
    </div>
  );
}
