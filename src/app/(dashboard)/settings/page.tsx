import { getBusinessSettings, getAuditLogs } from "@/services/settings.service";
import { getCurrentUser } from "@/lib/auth";
import { SettingsTabContainer } from "@/components/settings/settings-tab-container";
import { Settings } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Business Settings | Ruha Aura",
  description: "Boutique branding, sequence numbering, tax defaults, and social integrations",
};

interface SettingsPageProps {
  searchParams: Promise<{
    search?: string;
    tab?: string;
  }>;
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const params = await searchParams;
  const initialTab =
    params.tab === "integrations" || params.tab === "audit" || params.tab === "security"
      ? params.tab
      : "general";

  const [settings, auditLogsResult, currentUser] = await Promise.all([
    getBusinessSettings(),
    getAuditLogs({ search: params.search }),
    getCurrentUser(),
  ]);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-heading text-foreground flex items-center gap-2">
            <Settings className="w-6 h-6 text-primary" />
            Business Settings &amp; Channel APIs
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage store settings, WhatsApp, Instagram, Amazon SP-API &amp; Meesho integrations, and audit logs.
          </p>
        </div>
      </div>

      {/* Main Tabbed Container */}
      <SettingsTabContainer
        settings={settings}
        auditLogs={auditLogsResult.items as any}
        initialTab={initialTab}
        currentUser={
          currentUser
            ? { name: currentUser.name, email: currentUser.email }
            : undefined
        }
      />
    </div>
  );
}
