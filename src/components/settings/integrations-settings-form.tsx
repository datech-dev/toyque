"use client";

import { useState } from "react";
import { updateBusinessSettingsAction } from "@/actions/settings.actions";
import {
  syncMarketplaceOrdersAction,
  testChannelConnectionAction,
  ConnectionTestResponse,
} from "@/actions/integrations.actions";
import { toast } from "sonner";
import {
  MessageSquare,
  Camera,
  Copy,
  Check,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";

interface IntegrationsSettingsFormProps {
  initialSettings: Record<string, string>;
  originUrl?: string;
}

type ChannelKey = "whatsapp" | "instagram" | "amazon" | "meesho" | "delhivery";

export function IntegrationsSettingsForm({
  initialSettings,
  originUrl,
}: IntegrationsSettingsFormProps) {
  const [settings, setSettings] =
    useState<Record<string, string>>(initialSettings);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [testingChannel, setTestingChannel] = useState<ChannelKey | null>(null);
  const [syncingChannel, setSyncingChannel] = useState<
    "amazon" | "meesho" | null
  >(null);
  const [testResults, setTestResults] = useState<
    Partial<Record<ChannelKey, ConnectionTestResponse>>
  >({});

  const baseUrl =
    originUrl ||
    (typeof window !== "undefined"
      ? window.location.origin
      : "https://your-domain.com");

  const whatsappWebhookUrl = `${baseUrl}/api/webhooks/whatsapp`;
  const instagramWebhookUrl = `${baseUrl}/api/webhooks/instagram`;
  const amazonWebhookUrl = `${baseUrl}/api/webhooks/amazon`;
  const meeshoWebhookUrl = `${baseUrl}/api/webhooks/meesho`;
  const delhiveryWebhookUrl = `${baseUrl}/api/webhooks/delhivery`;

  const isDelhiveryConfigured = Boolean(
    settings.delhivery_api_token && settings.delhivery_pickup_location
  );

  const isWaConfigured = Boolean(
    settings.whatsapp_access_token && settings.whatsapp_phone_number_id
  );
  const isIgConfigured = Boolean(
    settings.instagram_access_token &&
      (settings.instagram_account_id ||
        settings.instagram_access_token?.startsWith("IGAA"))
  );
  const isAmzConfigured = Boolean(
    settings.amazon_seller_id &&
      settings.amazon_lwa_client_id &&
      settings.amazon_lwa_client_secret &&
      settings.amazon_lwa_refresh_token
  );
  const isMshConfigured = Boolean(
    settings.meesho_supplier_id &&
      settings.meesho_api_key &&
      settings.meesho_api_secret
  );

  const handleChange = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDisconnect = (channel: ChannelKey) => {
    if (channel === "whatsapp") {
      setSettings((prev) => ({
        ...prev,
        whatsapp_enabled: "false",
        whatsapp_access_token: "",
        whatsapp_phone_number_id: "",
      }));
    } else if (channel === "instagram") {
      setSettings((prev) => ({
        ...prev,
        instagram_enabled: "false",
        instagram_access_token: "",
        instagram_account_id: "",
      }));
    } else if (channel === "amazon") {
      setSettings((prev) => ({
        ...prev,
        amazon_enabled: "false",
        amazon_lwa_client_id: "",
        amazon_lwa_client_secret: "",
        amazon_lwa_refresh_token: "",
      }));
    } else if (channel === "delhivery") {
      setSettings((prev) => ({
        ...prev,
        delhivery_enabled: "false",
        delhivery_api_token: "",
        delhivery_webhook_secret: "",
      }));
    } else {
      setSettings((prev) => ({
        ...prev,
        meesho_enabled: "false",
        meesho_api_key: "",
        meesho_api_secret: "",
      }));
    }
    setTestResults((prev) => ({ ...prev, [channel]: undefined }));
    toast.info("Credentials cleared. Click 'Save All Integration Settings' to commit.");
  };

  const testConnection = async (channel: ChannelKey) => {
    setTestingChannel(channel);
    try {
      const res = await testChannelConnectionAction(channel, settings);
      setTestResults((prev) => ({ ...prev, [channel]: res }));
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Network error while testing channel API connection.");
    } finally {
      setTestingChannel(null);
    }
  };

  const handleSyncOrders = async (channel: "amazon" | "meesho") => {
    setSyncingChannel(channel);
    try {
      // Save latest settings first if credentials were typed cleanly
      await updateBusinessSettingsAction(settings);
      const res = await syncMarketplaceOrdersAction(channel);
      if (res.success) {
        const s = res.summary;
        toast.success(
          `${channel === "amazon" ? "Amazon" : "Meesho"} sync complete: ${
            s.createdCount
          } imported, ${s.skippedDuplicateCount} duplicates skipped${
            s.unmappedOrders.length > 0
              ? `, ${s.unmappedOrders.length} unmapped SKUs`
              : ""
          }.`
        );
      } else {
        toast.error(res.error);
      }
    } catch {
      toast.error("Failed to sync marketplace orders.");
    } finally {
      setSyncingChannel(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await updateBusinessSettingsAction(settings);
      if (res.success) {
        toast.success("All channel & marketplace API settings saved.");
      } else {
        toast.error(res.error || "Failed to update integration settings");
      }
    } catch {
      toast.error("Error saving integration settings");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderDiagnosticBanner = (channel: ChannelKey) => {
    const res = testResults[channel];
    if (!res) return null;
    return (
      <div
        className={`p-3 rounded-xl border text-xs space-y-1 ${
          res.success
            ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
            : "bg-rose-50/80 border-rose-200 text-rose-950"
        }`}
      >
        <div className="flex items-center gap-1.5 font-semibold">
          {res.success ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{res.message}</span>
        </div>
        {res.hint && (
          <p className="text-[11px] opacity-90 pl-5 leading-relaxed">
            {res.hint}
          </p>
        )}
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Server-Side Security Notice */}
      <div className="bg-[#FAF4E7] border border-[#EFE7D5] p-4 rounded-2xl space-y-2 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[#202321]">
          <ShieldCheck className="w-4 h-4 text-[#B38B45]" />
          <span>Official Server-Side Channel &amp; Marketplace APIs</span>
        </div>
        <p className="text-[#666] leading-relaxed">
          All tokens and secrets (Meta Cloud/Instagram Graph API, Amazon LWA SP-API, and Meesho Supplier Partner API) remain strictly server-side and all Test Connection calls verify live API responses directly.
        </p>
      </div>

      {/* 1. INSTAGRAM DIRECT GRAPH API */}
      <div className="bg-white p-5 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE4DC] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 border border-pink-200 flex items-center justify-center font-bold shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-[#202321]">
                  Instagram Business &amp; Direct Graph API
                </h2>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-semibold ${
                    settings.instagram_enabled === "true" && isIgConfigured
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  {settings.instagram_enabled === "true" && isIgConfigured
                    ? "Configured"
                    : "Disconnected"}
                </span>
              </div>
              <p className="text-xs text-[#777] mt-0.5">
                Supports both Facebook Page System User tokens (<code>EAA...</code>) and Instagram Login tokens (<code>IGAA...</code>).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => testConnection("instagram")}
              disabled={testingChannel === "instagram"}
              className="px-3 py-1.5 rounded-xl border border-[#EAE4DC] hover:bg-[#FAF4E7] text-xs font-medium text-[#202321] transition-colors flex items-center gap-1.5"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  testingChannel === "instagram" ? "animate-spin" : ""
                }`}
              />
              <span>
                {testingChannel === "instagram"
                  ? "Verifying..."
                  : "Test Live API"}
              </span>
            </button>
            {isIgConfigured && (
              <button
                type="button"
                onClick={() => handleDisconnect("instagram")}
                className="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium transition-colors"
              >
                Clear
              </button>
            )}
            <label className="relative inline-flex items-center cursor-pointer ml-1">
              <input
                type="checkbox"
                checked={settings.instagram_enabled === "true"}
                onChange={(e) =>
                  handleChange(
                    "instagram_enabled",
                    e.target.checked ? "true" : "false"
                  )
                }
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-[#DDD] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-pink-600"></div>
            </label>
          </div>
        </div>

        {renderDiagnosticBanner("instagram")}

        <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC] space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-[#202321] font-semibold">
            <span>Instagram Webhook Callback URL:</span>
            <button
              type="button"
              onClick={() => handleCopy(instagramWebhookUrl, "ig_url")}
              className="inline-flex items-center gap-1 text-[11px] text-[#B38B45] hover:text-[#8C6826] font-medium"
            >
              {copiedKey === "ig_url" ? (
                <Check className="w-3.5 h-3.5 text-pink-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === "ig_url" ? "Copied" : "Copy URL"}</span>
            </button>
          </div>
          <code className="block text-xs font-mono bg-white p-2 rounded-lg border border-[#EAE4DC] text-[#202321] break-all select-all">
            {instagramWebhookUrl}
          </code>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-medium text-[#555] mb-1">
              Instagram Business Account ID
            </label>
            <input
              type="text"
              placeholder="e.g. 17841425149773389"
              value={settings.instagram_account_id || ""}
              onChange={(e) =>
                handleChange("instagram_account_id", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              Webhook Verify Token
            </label>
            <input
              type="text"
              placeholder="toyque_webhook_verify_token"
              value={
                settings.instagram_verify_token ||
                "toyque_webhook_verify_token"
              }
              onChange={(e) =>
                handleChange("instagram_verify_token", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              Meta App Secret (HMAC)
            </label>
            <input
              type="password"
              placeholder="Optional app secret for webhooks"
              value={settings.meta_app_secret || ""}
              onChange={(e) => handleChange("meta_app_secret", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block font-medium text-[#555] mb-1">
              Access Token (Meta System User <code>EAA...</code> or Instagram Login{" "}
              <code>IGAA...</code>)
            </label>
            <input
              type="password"
              placeholder="EAAP... or IGAA..."
              value={settings.instagram_access_token || ""}
              onChange={(e) =>
                handleChange("instagram_access_token", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>
        </div>
      </div>

      {/* 2. AMAZON INDIA SELLING PARTNER API (SP-API) */}
      <div className="bg-white p-5 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE4DC] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center font-bold shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-[#202321]">
                  Amazon India Selling Partner API (SP-API)
                </h2>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-semibold ${
                    settings.amazon_enabled === "true" && isAmzConfigured
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  {settings.amazon_enabled === "true" && isAmzConfigured
                    ? "Configured"
                    : "Disconnected"}
                </span>
              </div>
              <p className="text-xs text-[#777] mt-0.5">
                Pull Amazon.in orders by SKU, push real-time stock quantities, and confirm MFN courier tracking via LWA OAuth 2.0.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => testConnection("amazon")}
              disabled={testingChannel === "amazon"}
              className="px-3 py-1.5 rounded-xl border border-[#EAE4DC] hover:bg-[#FAF4E7] text-xs font-medium text-[#202321] transition-colors flex items-center gap-1.5"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  testingChannel === "amazon" ? "animate-spin" : ""
                }`}
              />
              <span>
                {testingChannel === "amazon" ? "Verifying..." : "Test Live API"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleSyncOrders("amazon")}
              disabled={syncingChannel === "amazon"}
              className="px-3 py-1.5 rounded-xl bg-[#202321] hover:bg-black text-white text-xs font-medium transition-colors"
            >
              {syncingChannel === "amazon" ? "Syncing..." : "Sync Orders"}
            </button>
            {isAmzConfigured && (
              <button
                type="button"
                onClick={() => handleDisconnect("amazon")}
                className="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium transition-colors"
              >
                Clear
              </button>
            )}
            <label className="relative inline-flex items-center cursor-pointer ml-1">
              <input
                type="checkbox"
                checked={settings.amazon_enabled === "true"}
                onChange={(e) =>
                  handleChange(
                    "amazon_enabled",
                    e.target.checked ? "true" : "false"
                  )
                }
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-[#DDD] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-600"></div>
            </label>
          </div>
        </div>

        {renderDiagnosticBanner("amazon")}

        <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC] space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-[#202321] font-semibold">
            <span>Amazon EventBridge / Order Webhook URL:</span>
            <button
              type="button"
              onClick={() => handleCopy(amazonWebhookUrl, "amz_url")}
              className="inline-flex items-center gap-1 text-[11px] text-[#B38B45] hover:text-[#8C6826] font-medium"
            >
              {copiedKey === "amz_url" ? (
                <Check className="w-3.5 h-3.5 text-amber-700" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === "amz_url" ? "Copied" : "Copy URL"}</span>
            </button>
          </div>
          <code className="block text-xs font-mono bg-white p-2 rounded-lg border border-[#EAE4DC] text-[#202321] break-all select-all">
            {amazonWebhookUrl}
          </code>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-medium text-[#555] mb-1">
              Seller / Merchant ID
            </label>
            <input
              type="text"
              placeholder="e.g. A2XXXXXXXXXXXX"
              value={settings.amazon_seller_id || ""}
              onChange={(e) => handleChange("amazon_seller_id", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              Marketplace ID (India Default)
            </label>
            <input
              type="text"
              placeholder="A21TJRUUN4KGV"
              value={settings.amazon_marketplace_id || "A21TJRUUN4KGV"}
              onChange={(e) =>
                handleChange("amazon_marketplace_id", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              SP-API Regional Endpoint
            </label>
            <input
              type="text"
              placeholder="https://sellingpartnerapi-eu.amazon.com"
              value={
                settings.amazon_endpoint ||
                "https://sellingpartnerapi-eu.amazon.com"
              }
              onChange={(e) => handleChange("amazon_endpoint", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              LWA Client ID
            </label>
            <input
              type="text"
              placeholder="amzn1.application-oa2-client..."
              value={settings.amazon_lwa_client_id || ""}
              onChange={(e) =>
                handleChange("amazon_lwa_client_id", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              LWA Client Secret
            </label>
            <input
              type="password"
              placeholder="amzn1.oa2-cs..."
              value={settings.amazon_lwa_client_secret || ""}
              onChange={(e) =>
                handleChange("amazon_lwa_client_secret", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              Webhook HMAC Secret
            </label>
            <input
              type="password"
              placeholder="Optional signing secret"
              value={settings.amazon_webhook_secret || ""}
              onChange={(e) =>
                handleChange("amazon_webhook_secret", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block font-medium text-[#555] mb-1">
              Seller Refresh Token (<code>Atzr|...</code>)
            </label>
            <input
              type="password"
              placeholder="Atzr|IwEB..."
              value={settings.amazon_lwa_refresh_token || ""}
              onChange={(e) =>
                handleChange("amazon_lwa_refresh_token", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>
        </div>
      </div>

      {/* 3. MEESHO SUPPLIER API */}
      <div className="bg-white p-5 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE4DC] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200 flex items-center justify-center font-bold shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-[#202321]">
                  Meesho Supplier Partner API
                </h2>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-semibold ${
                    settings.meesho_enabled === "true" && isMshConfigured
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  {settings.meesho_enabled === "true" && isMshConfigured
                    ? "Configured"
                    : "Disconnected"}
                </span>
              </div>
              <p className="text-xs text-[#777] mt-0.5">
                Pull Meesho sub-orders with AWB &amp; label URLs, push SKU stock updates, and receive verified Meesho order webhooks.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => testConnection("meesho")}
              disabled={testingChannel === "meesho"}
              className="px-3 py-1.5 rounded-xl border border-[#EAE4DC] hover:bg-[#FAF4E7] text-xs font-medium text-[#202321] transition-colors flex items-center gap-1.5"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  testingChannel === "meesho" ? "animate-spin" : ""
                }`}
              />
              <span>
                {testingChannel === "meesho" ? "Verifying..." : "Test Live API"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleSyncOrders("meesho")}
              disabled={syncingChannel === "meesho"}
              className="px-3 py-1.5 rounded-xl bg-[#202321] hover:bg-black text-white text-xs font-medium transition-colors"
            >
              {syncingChannel === "meesho" ? "Syncing..." : "Sync Orders"}
            </button>
            {isMshConfigured && (
              <button
                type="button"
                onClick={() => handleDisconnect("meesho")}
                className="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium transition-colors"
              >
                Clear
              </button>
            )}
            <label className="relative inline-flex items-center cursor-pointer ml-1">
              <input
                type="checkbox"
                checked={settings.meesho_enabled === "true"}
                onChange={(e) =>
                  handleChange(
                    "meesho_enabled",
                    e.target.checked ? "true" : "false"
                  )
                }
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-[#DDD] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-fuchsia-600"></div>
            </label>
          </div>
        </div>

        {renderDiagnosticBanner("meesho")}

        <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC] space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-[#202321] font-semibold">
            <span>Meesho Webhook Callback URL:</span>
            <button
              type="button"
              onClick={() => handleCopy(meeshoWebhookUrl, "msh_url")}
              className="inline-flex items-center gap-1 text-[11px] text-[#B38B45] hover:text-[#8C6826] font-medium"
            >
              {copiedKey === "msh_url" ? (
                <Check className="w-3.5 h-3.5 text-fuchsia-700" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === "msh_url" ? "Copied" : "Copy URL"}</span>
            </button>
          </div>
          <code className="block text-xs font-mono bg-white p-2 rounded-lg border border-[#EAE4DC] text-[#202321] break-all select-all">
            {meeshoWebhookUrl}
          </code>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium text-[#555] mb-1">
              Meesho Supplier ID
            </label>
            <input
              type="text"
              placeholder="e.g. SUP_123456"
              value={settings.meesho_supplier_id || ""}
              onChange={(e) =>
                handleChange("meesho_supplier_id", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              Meesho API Base URL
            </label>
            <input
              type="text"
              placeholder="https://api.meeshosupply.com"
              value={
                settings.meesho_api_base_url || "https://api.meeshosupply.com"
              }
              onChange={(e) =>
                handleChange("meesho_api_base_url", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              Partner API Key / Client ID
            </label>
            <input
              type="text"
              placeholder="Meesho API Key"
              value={settings.meesho_api_key || ""}
              onChange={(e) => handleChange("meesho_api_key", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              Partner API Secret / Bearer Token
            </label>
            <input
              type="password"
              placeholder="Meesho Secret Token"
              value={settings.meesho_api_secret || ""}
              onChange={(e) =>
                handleChange("meesho_api_secret", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block font-medium text-[#555] mb-1">
              Webhook Signature Secret (HMAC-SHA256)
            </label>
            <input
              type="password"
              placeholder="Optional secret for validating x-meesho-signature"
              value={settings.meesho_webhook_secret || ""}
              onChange={(e) =>
                handleChange("meesho_webhook_secret", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>
        </div>
      </div>

      {/* 4. WHATSAPP BUSINESS CLOUD API */}
      <div className="bg-white p-5 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE4DC] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center font-bold shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-[#202321]">
                  WhatsApp Business Cloud API
                </h2>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-semibold ${
                    settings.whatsapp_enabled === "true" && isWaConfigured
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  {settings.whatsapp_enabled === "true" && isWaConfigured
                    ? "Configured"
                    : "Disconnected"}
                </span>
              </div>
              <p className="text-xs text-[#777] mt-0.5">
                Real-time concierge inquiries, customer support, and order dispatch notifications.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => testConnection("whatsapp")}
              disabled={testingChannel === "whatsapp"}
              className="px-3 py-1.5 rounded-xl border border-[#EAE4DC] hover:bg-[#FAF4E7] text-xs font-medium text-[#202321] transition-colors flex items-center gap-1.5"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  testingChannel === "whatsapp" ? "animate-spin" : ""
                }`}
              />
              <span>
                {testingChannel === "whatsapp"
                  ? "Verifying..."
                  : "Test Live API"}
              </span>
            </button>
            {isWaConfigured && (
              <button
                type="button"
                onClick={() => handleDisconnect("whatsapp")}
                className="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium transition-colors"
              >
                Clear
              </button>
            )}
            <label className="relative inline-flex items-center cursor-pointer ml-1">
              <input
                type="checkbox"
                checked={settings.whatsapp_enabled === "true"}
                onChange={(e) =>
                  handleChange(
                    "whatsapp_enabled",
                    e.target.checked ? "true" : "false"
                  )
                }
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-[#DDD] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>
        </div>

        {renderDiagnosticBanner("whatsapp")}

        <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC] space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-[#202321] font-semibold">
            <span>WhatsApp Webhook Callback URL:</span>
            <button
              type="button"
              onClick={() => handleCopy(whatsappWebhookUrl, "wa_url")}
              className="inline-flex items-center gap-1 text-[11px] text-[#B38B45] hover:text-[#8C6826] font-medium"
            >
              {copiedKey === "wa_url" ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === "wa_url" ? "Copied" : "Copy URL"}</span>
            </button>
          </div>
          <code className="block text-xs font-mono bg-white p-2 rounded-lg border border-[#EAE4DC] text-[#202321] break-all select-all">
            {whatsappWebhookUrl}
          </code>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium text-[#555] mb-1">
              WhatsApp Phone Number ID
            </label>
            <input
              type="text"
              placeholder="e.g. 102938475610293"
              value={settings.whatsapp_phone_number_id || ""}
              onChange={(e) =>
                handleChange("whatsapp_phone_number_id", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              Webhook Verify Token
            </label>
            <input
              type="text"
              placeholder="toyque_webhook_verify_token"
              value={
                settings.whatsapp_verify_token ||
                "toyque_webhook_verify_token"
              }
              onChange={(e) =>
                handleChange("whatsapp_verify_token", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block font-medium text-[#555] mb-1">
              System User Permanent Access Token
            </label>
            <input
              type="password"
              placeholder="EAAG..."
              value={settings.whatsapp_access_token || ""}
              onChange={(e) =>
                handleChange("whatsapp_access_token", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>
        </div>
      </div>

      {/* Delhivery Shipping API Card */}
      <div className="bg-white p-5 rounded-2xl border border-[#EAE4DC] shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE4DC] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center font-bold shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-[#202321]">
                  Delhivery Shipping &amp; Tracking API
                </h2>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-semibold ${
                    settings.delhivery_enabled === "true" && isDelhiveryConfigured
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  {settings.delhivery_enabled === "true" && isDelhiveryConfigured
                    ? `Active (${settings.delhivery_env || "staging"})`
                    : "Disconnected"}
                </span>
              </div>
              <p className="text-xs text-[#777] mt-0.5">
                Auto-manifest orders on confirmation, generate 4×6 shipping labels, and sync live shipment tracking.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => testConnection("delhivery")}
              disabled={testingChannel === "delhivery"}
              className="px-3 py-1.5 rounded-xl border border-[#EAE4DC] hover:bg-[#FAF4E7] text-xs font-medium text-[#202321] transition-colors flex items-center gap-1.5"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  testingChannel === "delhivery" ? "animate-spin" : ""
                }`}
              />
              <span>
                {testingChannel === "delhivery"
                  ? "Verifying..."
                  : "Test Live API"}
              </span>
            </button>
            {isDelhiveryConfigured && (
              <button
                type="button"
                onClick={() => handleDisconnect("delhivery")}
                className="px-2.5 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium transition-colors"
              >
                Clear
              </button>
            )}
            <label className="relative inline-flex items-center cursor-pointer ml-1">
              <input
                type="checkbox"
                checked={settings.delhivery_enabled === "true"}
                onChange={(e) =>
                  handleChange(
                    "delhivery_enabled",
                    e.target.checked ? "true" : "false"
                  )
                }
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-[#DDD] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>
        </div>

        {renderDiagnosticBanner("delhivery")}

        <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC] space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-[#202321] font-semibold">
            <span>Delhivery Webhook Callback URL:</span>
            <button
              type="button"
              onClick={() => handleCopy(delhiveryWebhookUrl, "dlv_url")}
              className="inline-flex items-center gap-1 text-[11px] text-[#B38B45] hover:text-[#8C6826] font-medium"
            >
              {copiedKey === "dlv_url" ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === "dlv_url" ? "Copied" : "Copy URL"}</span>
            </button>
          </div>
          <code className="block text-xs font-mono bg-white p-2 rounded-lg border border-[#EAE4DC] text-[#202321] break-all select-all">
            {delhiveryWebhookUrl}
          </code>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-medium text-[#555] mb-1">
              Environment
            </label>
            <select
              value={settings.delhivery_env || "staging"}
              onChange={(e) => handleChange("delhivery_env", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            >
              <option value="staging">Staging (staging-express.delhivery.com)</option>
              <option value="production">Production (track.delhivery.com)</option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              Pickup Warehouse Name (Exact match from Delhivery One)
            </label>
            <input
              type="text"
              placeholder="e.g. Toyque Main Warehouse"
              value={settings.delhivery_pickup_location || ""}
              onChange={(e) =>
                handleChange("delhivery_pickup_location", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block font-medium text-[#555] mb-1">
              Delhivery API Token
            </label>
            <input
              type="password"
              placeholder="Paste token from Delhivery One → Settings → API Setup"
              value={settings.delhivery_api_token || ""}
              onChange={(e) =>
                handleChange("delhivery_api_token", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#555] mb-1">
              Webhook Secret (Optional HMAC / Bearer Token)
            </label>
            <input
              type="password"
              placeholder="Shared secret for webhook validation"
              value={settings.delhivery_webhook_secret || ""}
              onChange={(e) =>
                handleChange("delhivery_webhook_secret", e.target.value)
              }
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321] focus:ring-1 focus:ring-[#B38B45] outline-none"
            />
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label className="block font-medium text-[#555] mb-1">Wt (g)</label>
              <input
                type="number"
                min={50}
                value={settings.delhivery_default_weight_grams || "300"}
                onChange={(e) =>
                  handleChange("delhivery_default_weight_grams", e.target.value)
                }
                className="w-full px-2 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321]"
              />
            </div>
            <div>
              <label className="block font-medium text-[#555] mb-1">L (cm)</label>
              <input
                type="number"
                min={1}
                value={settings.delhivery_default_length_cm || "15"}
                onChange={(e) =>
                  handleChange("delhivery_default_length_cm", e.target.value)
                }
                className="w-full px-2 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321]"
              />
            </div>
            <div>
              <label className="block font-medium text-[#555] mb-1">W (cm)</label>
              <input
                type="number"
                min={1}
                value={settings.delhivery_default_width_cm || "12"}
                onChange={(e) =>
                  handleChange("delhivery_default_width_cm", e.target.value)
                }
                className="w-full px-2 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321]"
              />
            </div>
            <div>
              <label className="block font-medium text-[#555] mb-1">H (cm)</label>
              <input
                type="number"
                min={1}
                value={settings.delhivery_default_height_cm || "8"}
                onChange={(e) =>
                  handleChange("delhivery_default_height_cm", e.target.value)
                }
                className="w-full px-2 py-2 rounded-xl border border-[#EAE4DC] bg-[#FAF8F5] text-xs font-mono text-[#202321]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-2.5 bg-[#202321] text-white text-xs font-semibold rounded-xl hover:bg-[#333] transition-colors flex items-center gap-2 shadow-xs disabled:opacity-50"
        >
          <ShieldCheck className="w-4 h-4 text-[#B38B45]" />
          <span>
            {isSubmitting
              ? "Saving Integrations..."
              : "Save All Integration Settings"}
          </span>
        </button>
      </div>
    </form>
  );
}
