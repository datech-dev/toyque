import { prisma } from "@/lib/prisma";

const FB_GRAPH_BASE = "https://graph.facebook.com/v21.0";
const IG_GRAPH_BASE = "https://graph.instagram.com/v21.0";

export interface InstagramCredentials {
  token: string;
  accountId: string;
  verifyToken: string;
  appSecret: string;
  enabled: boolean;
  graphBase: string;
  tokenMode: "instagram_login" | "facebook_page";
}

export interface InstagramMediaItem {
  id: string;
  caption?: string;
  mediaType: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  mediaUrl?: string;
  thumbnailUrl?: string;
  permalink: string;
  timestamp: string;
  likeCount: number;
  commentsCount: number;
}

export interface InstagramAccountMetrics {
  id: string;
  name: string;
  username: string;
  biography: string;
  website: string;
  profilePictureUrl?: string;
  followersCount: number;
  followsCount: number;
  mediaCount: number;
  recentMedia: InstagramMediaItem[];
}

export interface InstagramSyncResult {
  isConnected: boolean;
  status: "CONNECTED" | "ERROR" | "NOT_CONFIGURED";
  error?: string;
  errorCode?: number;
  diagnosticHint?: string;
  requiresReconnect?: boolean;
  account?: InstagramAccountMetrics;
  lastSyncedAt?: string;
  isCached?: boolean;
}

/**
 * Determine which Meta Graph host to call based on token format:
 * - Tokens starting with IGAA belong to the Instagram API with Instagram Login (graph.instagram.com).
 * - Tokens starting with EAA belong to Facebook Login / System Users (graph.facebook.com).
 */
export function resolveInstagramGraphEndpoint(token: string): {
  graphBase: string;
  tokenMode: "instagram_login" | "facebook_page";
} {
  const trimmed = token.trim();
  if (trimmed.startsWith("IGAA") || trimmed.startsWith("IGQ")) {
    return { graphBase: IG_GRAPH_BASE, tokenMode: "instagram_login" };
  }
  return { graphBase: FB_GRAPH_BASE, tokenMode: "facebook_page" };
}

/**
 * Resolve Instagram credentials server-side from BusinessSettings or .env fallback.
 */
export async function resolveInstagramCredentials(override?: {
  token?: string;
  accountId?: string;
}): Promise<InstagramCredentials> {
  const settingsRows = await prisma.businessSetting.findMany({
    where: {
      key: {
        in: [
          "instagram_access_token",
          "instagram_account_id",
          "instagram_verify_token",
          "meta_app_secret",
          "instagram_enabled",
        ],
      },
    },
  });

  const map = Object.fromEntries(settingsRows.map((s) => [s.key, s.value]));

  const token = (
    override?.token ||
    map.instagram_access_token ||
    process.env.INSTAGRAM_ACCESS_TOKEN ||
    ""
  ).trim();

  const accountId = (
    override?.accountId ||
    map.instagram_account_id ||
    process.env.INSTAGRAM_ACCOUNT_ID ||
    ""
  ).trim();

  const verifyToken = (
    map.instagram_verify_token ||
    process.env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN ||
    "ruha_aura_webhook_verify_token"
  ).trim();

  const appSecret = (
    map.meta_app_secret ||
    process.env.META_APP_SECRET ||
    ""
  ).trim();

  const enabled = map.instagram_enabled !== "false";
  const { graphBase, tokenMode } = resolveInstagramGraphEndpoint(token);

  return {
    token,
    accountId,
    verifyToken,
    appSecret,
    enabled,
    graphBase,
    tokenMode,
  };
}

/**
 * Translate raw Meta Graph API errors into clear setup remediation hints.
 */
export function diagnoseMetaApiError(errorPayload: any, status: number): {
  message: string;
  code?: number;
  hint: string;
  requiresReconnect: boolean;
} {
  const errObj = errorPayload?.error || {};
  const code = typeof errObj.code === "number" ? errObj.code : status;
  const rawMessage: string =
    errObj.message || `Meta Graph API returned HTTP ${status}`;
  const lower = rawMessage.toLowerCase();

  if (code === 190 || lower.includes("session") || lower.includes("expired")) {
    return {
      code,
      message: "Instagram access token has expired or been invalidated.",
      hint: "Generate a fresh Permanent System User Token (EAA...) or Instagram Business Login Token (IGAA...) in Meta Business Suite and paste it into Settings → Integrations.",
      requiresReconnect: true,
    };
  }

  if (
    code === 200 ||
    code === 10 ||
    lower.includes("blocked") ||
    lower.includes("permission")
  ) {
    return {
      code,
      message: `Meta API access blocked (${rawMessage}).`,
      hint: "Your Meta App must be switched to Live Mode (or this account added as an App Tester with instagram_basic & instagram_manage_messages granted), and the Page/IG account must be re-linked in Meta Business Settings.",
      requiresReconnect: true,
    };
  }

  return {
    code,
    message: rawMessage,
    hint: "Verify your Instagram Business Account ID matches the Page-linked IG User ID and your token is valid.",
    requiresReconnect: status === 401 || status === 403,
  };
}

/**
 * Live server-side connection verification used by Settings → Test Connection.
 */
export async function verifyInstagramConnection(override?: {
  token?: string;
  accountId?: string;
}): Promise<{
  success: boolean;
  message: string;
  hint?: string;
  errorCode?: number;
  details?: {
    id: string;
    name: string;
    username: string;
    followersCount: number;
    tokenMode: string;
  };
}> {
  const creds = await resolveInstagramCredentials(override);

  if (!creds.token) {
    return {
      success: false,
      message: "Instagram Access Token is missing.",
      hint: "Provide a Meta System User Access Token (EAA...) or Instagram Login Token (IGAA...).",
    };
  }

  const targetNode =
    creds.tokenMode === "instagram_login"
      ? "me"
      : creds.accountId || "me";

  const fields =
    creds.tokenMode === "instagram_login"
      ? "id,username,name,followers_count,media_count"
      : "id,name,username,followers_count,media_count";

  try {
    const res = await fetch(`${creds.graphBase}/${targetNode}?fields=${fields}`, {
      headers: {
        Authorization: `Bearer ${creds.token}`,
      },
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || data.error) {
      const diag = diagnoseMetaApiError(data, res.status);
      return {
        success: false,
        message: diag.message,
        hint: diag.hint,
        errorCode: diag.code,
      };
    }

    return {
      success: true,
      message: `Connected to @${data.username || data.name || data.id} via ${
        creds.tokenMode === "instagram_login" ? "Instagram Login API" : "Meta Graph API"
      }.`,
      details: {
        id: data.id,
        name: data.name || data.username || "Ruha Aura",
        username: data.username || "",
        followersCount: Number(data.followers_count || 0),
        tokenMode: creds.tokenMode,
      },
    };
  } catch (err: unknown) {
    return {
      success: false,
      message:
        err instanceof Error
          ? `Network error calling Meta Graph API: ${err.message}`
          : "Network error calling Meta Graph API.",
    };
  }
}

/**
 * Fetch verified live metrics for Ruha Aura's official Instagram Professional account
 * from Meta Graph API v21.0, keeping tokens server-side only.
 */
export async function getInstagramAccountMetrics(
  options: { forceFresh?: boolean } = {}
): Promise<InstagramSyncResult> {
  try {
    const [creds, cacheRow, lastSyncRow] = await Promise.all([
      resolveInstagramCredentials(),
      prisma.businessSetting.findUnique({ where: { key: "instagram_cached_metrics" } }),
      prisma.businessSetting.findUnique({ where: { key: "instagram_last_sync_at" } }),
    ]);

    if (!creds.token || (!creds.accountId && creds.tokenMode === "facebook_page")) {
      return {
        isConnected: false,
        status: "NOT_CONFIGURED",
        error: "Instagram account not configured in Settings → Integrations.",
        diagnosticHint:
          "Add your Instagram Account ID and Meta Access Token under Settings → Channel & Marketplace Integrations.",
        requiresReconnect: true,
      };
    }

    // Check recent cached metrics (< 5 min) unless forceFresh is requested
    const lastSyncedAt = lastSyncRow?.value;
    if (!options.forceFresh && cacheRow?.value && lastSyncedAt) {
      const ageMs = Date.now() - new Date(lastSyncedAt).getTime();
      if (ageMs < 5 * 60 * 1000) {
        try {
          const cachedData: InstagramAccountMetrics = JSON.parse(cacheRow.value);
          return {
            isConnected: true,
            status: "CONNECTED",
            account: cachedData,
            lastSyncedAt,
            isCached: true,
          };
        } catch {
          // Fall through to live fetch
        }
      }
    }

    const nodeId =
      creds.tokenMode === "instagram_login"
        ? creds.accountId || "me"
        : creds.accountId;

    const profileRes = await fetch(
      `${creds.graphBase}/${nodeId}?fields=id,name,username,profile_picture_url,followers_count,follows_count,media_count,biography,website`,
      {
        headers: {
          Authorization: `Bearer ${creds.token}`,
        },
        cache: "no-store",
      }
    );
    const profileData = await profileRes.json();

    if (!profileRes.ok || profileData.error) {
      const diag = diagnoseMetaApiError(profileData, profileRes.status);

      if (cacheRow?.value && lastSyncedAt) {
        try {
          const cached = JSON.parse(cacheRow.value);
          return {
            isConnected: false,
            status: "ERROR",
            error: diag.message,
            errorCode: diag.code,
            diagnosticHint: diag.hint,
            requiresReconnect: diag.requiresReconnect,
            account: cached,
            lastSyncedAt,
            isCached: true,
          };
        } catch {}
      }

      return {
        isConnected: false,
        status: "ERROR",
        error: diag.message,
        errorCode: diag.code,
        diagnosticHint: diag.hint,
        requiresReconnect: diag.requiresReconnect,
      };
    }

    // Fetch recent media (reels / posts)
    let recentMedia: InstagramMediaItem[] = [];
    try {
      const mediaRes = await fetch(
        `${creds.graphBase}/${nodeId}/media?fields=id,caption,media_type,media_url,permalink,thumbnail_url,timestamp,like_count,comments_count&limit=4`,
        {
          headers: {
            Authorization: `Bearer ${creds.token}`,
          },
          cache: "no-store",
        }
      );
      if (mediaRes.ok) {
        const mediaJson = await mediaRes.json();
        if (Array.isArray(mediaJson.data)) {
          recentMedia = mediaJson.data.map((m: any) => ({
            id: m.id,
            caption: m.caption || "",
            mediaType: m.media_type || "IMAGE",
            mediaUrl: m.media_url,
            thumbnailUrl: m.thumbnail_url || m.media_url,
            permalink:
              m.permalink || `https://instagram.com/${profileData.username}`,
            timestamp: m.timestamp,
            likeCount: Number(m.like_count || 0),
            commentsCount: Number(m.comments_count || 0),
          }));
        }
      }
    } catch {
      recentMedia = [];
    }

    const accountMetrics: InstagramAccountMetrics = {
      id: profileData.id,
      name: profileData.name || "Ruha Aura",
      username: profileData.username || "ruhaaura.store",
      biography: profileData.biography || "",
      website: profileData.website || "",
      profilePictureUrl: profileData.profile_picture_url,
      followersCount: Number(profileData.followers_count || 0),
      followsCount: Number(profileData.follows_count || 0),
      mediaCount: Number(profileData.media_count || 0),
      recentMedia,
    };

    const syncTimestamp = new Date().toISOString();

    await Promise.all([
      prisma.businessSetting.upsert({
        where: { key: "instagram_cached_metrics" },
        update: { value: JSON.stringify(accountMetrics), group: "social" },
        create: {
          key: "instagram_cached_metrics",
          value: JSON.stringify(accountMetrics),
          group: "social",
        },
      }),
      prisma.businessSetting.upsert({
        where: { key: "instagram_last_sync_at" },
        update: { value: syncTimestamp, group: "social" },
        create: {
          key: "instagram_last_sync_at",
          value: syncTimestamp,
          group: "social",
        },
      }),
    ]);

    return {
      isConnected: true,
      status: "CONNECTED",
      account: accountMetrics,
      lastSyncedAt: syncTimestamp,
      isCached: false,
    };
  } catch (err: any) {
    return {
      isConnected: false,
      status: "ERROR",
      error: err.message || "Failed to communicate with Meta Graph API.",
      requiresReconnect: false,
    };
  }
}
