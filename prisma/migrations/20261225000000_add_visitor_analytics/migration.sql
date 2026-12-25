-- CreateEnum
CREATE TYPE "TrafficSourceType" AS ENUM ('ORGANIC_SEARCH', 'PAID_SEARCH', 'SOCIAL', 'INSTAGRAM', 'WHATSAPP', 'EMAIL', 'REFERRAL', 'DIRECT');

-- CreateEnum
CREATE TYPE "AnalyticsDeviceType" AS ENUM ('MOBILE', 'TABLET', 'DESKTOP', 'OTHER');

-- CreateEnum
CREATE TYPE "AnalyticsPageType" AS ENUM ('HOME', 'SHOP', 'PRODUCT', 'COLLECTION', 'GIFT_FINDER', 'RETURN_GIFTS', 'CART', 'CHECKOUT', 'ABOUT', 'CONTACT', 'OTHER');

-- CreateEnum
CREATE TYPE "SearchLogSource" AS ENUM ('OVERLAY', 'SHOP_PAGE', 'REFERRER_ORGANIC', 'UTM_TERM');

-- CreateEnum
CREATE TYPE "AnalyticsEventType" AS ENUM ('PRODUCT_VIEW', 'ADD_TO_CART', 'BEGIN_CHECKOUT', 'PURCHASE', 'WISHLIST_ADD', 'OUTBOUND_WHATSAPP', 'RETURN_GIFT_QUOTE');

-- CreateTable
CREATE TABLE "visitor_sessions" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "visitor_id" TEXT NOT NULL,
    "landing_path" TEXT NOT NULL,
    "referrer" TEXT,
    "referrer_host" TEXT,
    "source" "TrafficSourceType" NOT NULL DEFAULT 'DIRECT',
    "search_engine" TEXT,
    "search_keyword" TEXT,
    "utm_source" TEXT,
    "utm_medium" TEXT,
    "utm_campaign" TEXT,
    "utm_term" TEXT,
    "utm_content" TEXT,
    "device_type" "AnalyticsDeviceType" NOT NULL DEFAULT 'DESKTOP',
    "browser" TEXT,
    "os" TEXT,
    "country" TEXT,
    "region" TEXT,
    "city" TEXT,
    "page_count" INTEGER NOT NULL DEFAULT 1,
    "duration_seconds" INTEGER NOT NULL DEFAULT 0,
    "is_bounce" BOOLEAN NOT NULL DEFAULT true,
    "has_searched" BOOLEAN NOT NULL DEFAULT false,
    "has_viewed_product" BOOLEAN NOT NULL DEFAULT false,
    "has_added_to_cart" BOOLEAN NOT NULL DEFAULT false,
    "has_purchased" BOOLEAN NOT NULL DEFAULT false,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "visitor_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "page_view_events" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "visitor_id" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "page_title" TEXT,
    "page_type" "AnalyticsPageType" NOT NULL DEFAULT 'OTHER',
    "product_id" TEXT,
    "product_name" TEXT,
    "category_slug" TEXT,
    "search_query" TEXT,
    "referrer" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "page_view_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_query_logs" (
    "id" TEXT NOT NULL,
    "session_id" TEXT,
    "visitor_id" TEXT,
    "query" TEXT NOT NULL,
    "raw_query" TEXT NOT NULL,
    "source" "SearchLogSource" NOT NULL DEFAULT 'SHOP_PAGE',
    "results_count" INTEGER,
    "clicked_product_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_query_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_events" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "visitor_id" TEXT NOT NULL,
    "event_type" "AnalyticsEventType" NOT NULL,
    "path" TEXT,
    "product_id" TEXT,
    "product_name" TEXT,
    "category_slug" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "visitor_sessions_session_id_key" ON "visitor_sessions"("session_id");
CREATE INDEX "visitor_sessions_visitor_id_idx" ON "visitor_sessions"("visitor_id");
CREATE INDEX "visitor_sessions_started_at_idx" ON "visitor_sessions"("started_at");
CREATE INDEX "visitor_sessions_source_started_at_idx" ON "visitor_sessions"("source", "started_at");
CREATE INDEX "visitor_sessions_search_keyword_idx" ON "visitor_sessions"("search_keyword");

-- CreateIndex
CREATE INDEX "page_view_events_session_id_idx" ON "page_view_events"("session_id");
CREATE INDEX "page_view_events_path_created_at_idx" ON "page_view_events"("path", "created_at");
CREATE INDEX "page_view_events_page_type_created_at_idx" ON "page_view_events"("page_type", "created_at");
CREATE INDEX "page_view_events_product_id_created_at_idx" ON "page_view_events"("product_id", "created_at");
CREATE INDEX "page_view_events_created_at_idx" ON "page_view_events"("created_at");

-- CreateIndex
CREATE INDEX "search_query_logs_query_created_at_idx" ON "search_query_logs"("query", "created_at");
CREATE INDEX "search_query_logs_source_created_at_idx" ON "search_query_logs"("source", "created_at");
CREATE INDEX "search_query_logs_created_at_idx" ON "search_query_logs"("created_at");

-- CreateIndex
CREATE INDEX "analytics_events_event_type_created_at_idx" ON "analytics_events"("event_type", "created_at");
CREATE INDEX "analytics_events_product_id_created_at_idx" ON "analytics_events"("product_id", "created_at");
CREATE INDEX "analytics_events_session_id_idx" ON "analytics_events"("session_id");

-- AddForeignKey
ALTER TABLE "page_view_events" ADD CONSTRAINT "page_view_events_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "visitor_sessions"("session_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_events" ADD CONSTRAINT "analytics_events_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "visitor_sessions"("session_id") ON DELETE CASCADE ON UPDATE CASCADE;
