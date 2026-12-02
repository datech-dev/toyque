"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { InstagramIcon } from "@/components/shared/icons";
import {
  RefreshCw,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Clock,
  Maximize2,
  X,
  Heart,
  Film,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { InstagramSyncResult } from "@/services/instagram.service";
import { refreshInstagramMetricsAction } from "@/actions/instagram.actions";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface InstagramSyncCardProps {
  initialData: InstagramSyncResult;
  className?: string;
}

export function InstagramSyncCard({ initialData, className }: InstagramSyncCardProps) {
  const [data, setData] = useState<InstagramSyncResult>(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    Promise.resolve().then(() => setNowMs(Date.now()));
    const interval = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  // Close modal on Escape key press
  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await refreshInstagramMetricsAction();
      setData(res);
      if (res.isConnected) {
        toast.success("Instagram metrics refreshed successfully from Meta Graph API!");
      } else {
        toast.error(res.error || "Failed to refresh Instagram metrics.");
      }
    } catch {
      toast.error("Network error while syncing with Meta Graph API.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const account = data.account;
  const isConnected = data.isConnected && !!account;
  const requiresReconnect = data.requiresReconnect;

  // Format relative sync time
  const formatSyncTime = (isoString?: string) => {
    if (!isoString) return "Never synced";
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return "Recently";
    if (nowMs === null) {
      return date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
    }
    const diffMs = nowMs - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
  };

  return (
    <>
      {/* 1. Compact Dashboard Widget: Low Height, Minimal Padding */}
      <div
        className={cn(
          "bg-white rounded-2xl border border-[#EAE4DC] p-3 sm:px-4 sm:py-3 shadow-2xs transition-all",
          className
        )}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Left: Instagram Icon + Account Name + Status Badge */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center shadow-xs shrink-0">
              <InstagramIcon className="w-4 h-4 text-white" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold font-heading text-[#202321] truncate">
                  {isConnected ? (account?.name || "Ruha Aura") : "Instagram Live Sync"}
                </span>

                {isConnected && account?.username && (
                  <span className="text-[11px] text-[#B38B45] font-medium hidden md:inline truncate">
                    @{account.username}
                  </span>
                )}

                {isConnected ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                    <AlertCircle className="w-3 h-3 text-amber-600" />
                    {data.status === "NOT_CONFIGURED" ? "Not Configured" : "Sync Error"}
                  </span>
                )}
              </div>

              {/* Sync Timestamp Subtitle */}
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono mt-0.5">
                <Clock className="w-2.5 h-2.5 text-slate-400" />
                <span>Synced {formatSyncTime(data.lastSyncedAt)}</span>
                {data.isCached && (
                  <span className="text-[9px] px-1 py-0.2 rounded bg-[#FAF8F5] text-slate-500 border border-[#EAE4DC] font-sans">
                    Cached
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center/Right: Essential Live Metrics (Followers, Media, Following) */}
          {isConnected && (
            <div className="flex items-center gap-2.5 py-1 px-2.5 bg-[#FAF8F5] rounded-xl border border-[#EAE4DC]/80 self-start sm:self-auto">
              <div className="flex items-baseline gap-1 text-center">
                <span className="text-xs font-bold text-[#202321]">
                  {account?.followersCount ?? 0}
                </span>
                <span className="text-[10px] text-slate-500 font-medium">Followers</span>
              </div>
              <span className="text-slate-300">•</span>
              <div className="flex items-baseline gap-1 text-center">
                <span className="text-xs font-bold text-[#202321]">
                  {account?.mediaCount ?? 0}
                </span>
                <span className="text-[10px] text-slate-500 font-medium">Media</span>
              </div>
              <span className="text-slate-300">•</span>
              <div className="flex items-baseline gap-1 text-center">
                <span className="text-xs font-bold text-[#202321]">
                  {account?.followsCount ?? 0}
                </span>
                <span className="text-[10px] text-slate-500 font-medium">Following</span>
              </div>
            </div>
          )}

          {/* Action Buttons: Refresh & Expand */}
          <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="px-2.5 py-1 text-xs font-medium rounded-lg bg-[#FAF8F5] hover:bg-[#F3EBD8] text-[#202321] border border-[#EAE4DC] transition-colors flex items-center gap-1.5 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45] disabled:opacity-60"
              title="Refresh live metrics from Meta Graph API"
              aria-label="Refresh live metrics"
            >
              <RefreshCw className={cn("w-3 h-3 text-[#B38B45]", isRefreshing && "animate-spin")} />
              <span className="hidden sm:inline">{isRefreshing ? "Syncing..." : "Refresh"}</span>
            </button>

            <button
              onClick={() => setIsModalOpen(true)}
              className="px-2.5 py-1 text-xs font-medium rounded-lg bg-[#FAF8F5] hover:bg-[#F3EBD8] text-[#202321] border border-[#EAE4DC] transition-colors flex items-center gap-1.5 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B38B45]"
              title="Open full Instagram details and media preview"
              aria-label="Expand Instagram details"
            >
              <Maximize2 className="w-3 h-3 text-slate-600" />
              <span>Expand</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Detailed Modal: Opens on Expand Click */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
          aria-labelledby="instagram-modal-title"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#EAE4DC] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAE4DC] bg-[#FAF8F5]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center shadow-xs">
                  <InstagramIcon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h2 id="instagram-modal-title" className="text-sm font-bold font-heading text-[#202321]">
                    Instagram Channel Details
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Official Meta Graph API v21.0 integration • Verified Store Channel
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg bg-white hover:bg-[#FAF8F5] text-[#202321] border border-[#EAE4DC] transition-colors flex items-center gap-1.5 shadow-2xs disabled:opacity-60"
                  title="Refresh metrics now"
                >
                  <RefreshCw className={cn("w-3 h-3 text-[#B38B45]", isRefreshing && "animate-spin")} />
                  <span>{isRefreshing ? "Syncing..." : "Sync Now"}</span>
                </button>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-[#202321] hover:bg-white transition-colors"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: Scrollable */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {!isConnected ? (
                /* Disconnected / Error State */
                <div className="py-8 flex flex-col items-center justify-center text-center px-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3 border border-amber-200 shadow-2xs">
                    <AlertCircle className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-bold text-[#202321]">
                    {requiresReconnect ? "Instagram Authorization Needed" : "Live Instagram Feed Unavailable"}
                  </h3>
                  <p className="text-xs text-slate-600 max-w-md mt-1.5 leading-relaxed">
                    {data.error ||
                      "Your Instagram token has expired or is not configured. Connect your official account in Settings to restore live audience insights and DM sync."}
                  </p>
                  {data.diagnosticHint && (
                    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2 max-w-md mt-3 mb-5 leading-relaxed">
                      {data.diagnosticHint}
                    </p>
                  )}
                  <div className="flex items-center gap-2.5 mt-3">
                    <Link
                      href="/settings?tab=integrations"
                      onClick={() => setIsModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#202321] hover:bg-slate-800 text-white transition-colors shadow-xs"
                    >
                      Fix Instagram in Settings
                    </Link>
                    <button
                      onClick={handleRefresh}
                      className="px-3.5 py-2 rounded-xl text-xs font-medium bg-[#FAF8F5] hover:bg-[#F3EBD8] text-[#202321] border border-[#EAE4DC] transition-colors"
                    >
                      Retry Connection
                    </button>
                  </div>
                </div>
              ) : (
                /* Connected State with Rich Details */
                <>
                  {/* Account Profile Card */}
                  <div className="flex items-center justify-between bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl p-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {account?.profilePictureUrl ? (
                        <div className="relative w-11 h-11 rounded-full overflow-hidden border border-[#EAE4DC] shrink-0">
                          <Image
                            src={account.profilePictureUrl}
                            alt={account.name}
                            fill
                            className="object-cover"
                            sizes="44px"
                          />
                        </div>
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-[#B38B45]/10 text-[#B38B45] flex items-center justify-center font-bold text-sm shrink-0">
                          RA
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-[#202321] truncate">{account?.name}</span>
                          <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" />
                        </div>
                        <a
                          href={`https://instagram.com/${account?.username}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-[#B38B45] font-medium hover:underline flex items-center gap-1 truncate mt-0.5"
                        >
                          @{account?.username}
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>
                    </div>

                    <Link
                      href="/inbox"
                      onClick={() => setIsModalOpen(false)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-[#EAE4DC] text-[#202321] hover:bg-[#FAF8F5] transition-colors shrink-0 shadow-2xs flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#B38B45]" />
                      <span>Open Direct Messages</span>
                    </Link>
                  </div>

                  {/* 3 Audience Metrics Cards */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-white border border-[#EAE4DC] text-center shadow-2xs">
                      <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
                        Followers
                      </span>
                      <p className="text-2xl font-bold font-heading text-[#202321] mt-0.5">
                        {account?.followersCount}
                      </p>
                      <span className="text-[10px] text-emerald-600 font-semibold block mt-0.5">
                        Live Meta Audience
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-[#EAE4DC] text-center shadow-2xs">
                      <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
                        Published Media
                      </span>
                      <p className="text-2xl font-bold font-heading text-[#202321] mt-0.5">
                        {account?.mediaCount}
                      </p>
                      <span className="text-[10px] text-slate-500 font-medium block mt-0.5">
                        Reels &amp; Posts
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-[#EAE4DC] text-center shadow-2xs">
                      <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
                        Following
                      </span>
                      <p className="text-2xl font-bold font-heading text-[#202321] mt-0.5">
                        {account?.followsCount}
                      </p>
                      <span className="text-[10px] text-slate-500 font-medium block mt-0.5">
                        Industry Peers
                      </span>
                    </div>
                  </div>

                  {/* Recent Media Gallery Grid */}
                  {account?.recentMedia && account.recentMedia.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between text-xs px-0.5">
                        <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                          <Film className="w-3.5 h-3.5 text-[#B38B45]" /> Recent Official Media
                        </span>
                        <span className="text-[11px] text-slate-400">Click to view on Instagram</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {account.recentMedia.map((media) => (
                          <a
                            key={media.id}
                            href={media.permalink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group relative aspect-square rounded-xl overflow-hidden border border-[#EAE4DC] bg-slate-900 block shadow-2xs hover:shadow-xs transition-shadow"
                          >
                            {media.thumbnailUrl || media.mediaUrl ? (
                              <Image
                                src={media.thumbnailUrl || media.mediaUrl!}
                                alt={media.caption ? media.caption.slice(0, 40) : "Instagram Post"}
                                fill
                                className="object-cover transition-transform duration-300 group-hover:scale-105"
                                sizes="(max-width: 640px) 50vw, 25vw"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-400 bg-slate-800">
                                <InstagramIcon className="w-6 h-6" />
                              </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-80 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2">
                              <div className="flex items-center justify-between text-white text-[10px] font-bold">
                                <span className="flex items-center gap-1">
                                  <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
                                  {media.likeCount}
                                </span>
                                <span className="text-[9px] uppercase px-1 py-0.2 rounded bg-black/40 text-slate-300">
                                  {media.mediaType === "VIDEO" ? "Reel" : "Post"}
                                </span>
                              </div>
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sync Details & Security Notice */}
                  <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC] flex items-center justify-between text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Meta Graph API v21.0 Connection Secure</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">
                      Last synced: {formatSyncTime(data.lastSyncedAt)}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 border-t border-[#EAE4DC] bg-[#FAF8F5] flex items-center justify-between text-xs text-slate-500">
              <span>Channel: Official Ruha Aura Instagram (@{account?.username || "ruhaaura.store"})</span>
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg bg-white border border-[#EAE4DC] text-[#202321] hover:bg-[#FAF6F0] font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
