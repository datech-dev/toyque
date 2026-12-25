import { Suspense } from "react";
import "@/app/storefront-reference.css";
import { AnnouncementBar } from "@/components/storefront/announcement-bar";
import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { StorefrontFooter } from "@/components/storefront/storefront-footer";
import { FloatingActions } from "@/components/storefront/floating-actions";
import { MotionProvider } from "@/components/storefront/motion-provider";
import { AnalyticsTracker } from "@/components/storefront/analytics-tracker";
import { getStorefrontConfig } from "@/services/storefront.service";

export const dynamic = "force-dynamic";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const config = await getStorefrontConfig();

  return (
    <MotionProvider>
      <div className="min-h-screen flex flex-col bg-white text-[#1e2251] selection:bg-[#ffc93c] selection:text-[#1e2251] fk-font-body antialiased">
        {/* SECTION 1: MARQUEE ANNOUNCEMENT BAR */}
        <AnnouncementBar
          enabled={config.announcement.enabled}
          text={config.announcement.text}
          link={config.announcement.link}
        />

        {/* SECTION 2: STICKY 2-ROW HEADER */}
        <StorefrontHeader navLinks={config.mainMenu} />

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 w-full overflow-x-clip">{children}</main>

        {/* SECTION 11: NAVY FOOTER */}
        <StorefrontFooter />

        {/* FLOATING ACTIONS: WHATSAPP PILL + SCROLL TO TOP */}
        <FloatingActions />

        {/* FIRST-PARTY VISITOR & SEARCH ANALYTICS */}
        <Suspense fallback={null}>
          <AnalyticsTracker />
        </Suspense>
      </div>
    </MotionProvider>
  );
}

