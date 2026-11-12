import { AnnouncementBar } from "@/components/storefront/announcement-bar";
import { StorefrontHeader } from "@/components/storefront/storefront-header";
import { StorefrontFooter } from "@/components/storefront/storefront-footer";
import { getStorefrontConfig } from "@/services/storefront.service";

export const dynamic = "force-dynamic";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const config = await getStorefrontConfig();

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F0E8] text-[#352A24] selection:bg-[#713D45] selection:text-white font-sans antialiased">
      {/* SECTION 1: ANNOUNCEMENT BAR */}
      <AnnouncementBar
        enabled={config.announcement.enabled}
        text={config.announcement.text}
        link={config.announcement.link}
      />

      {/* SECTION 2: HEADER AND NAVIGATION */}
      <StorefrontHeader />

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 w-full">{children}</main>

      {/* SECTION 11: FOOTER */}
      <StorefrontFooter />
    </div>
  );
}

