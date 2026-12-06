"use client";

import { useState } from "react";
import { BusinessSettingsForm } from "./business-settings-form";
import { IntegrationsSettingsForm } from "./integrations-settings-form";
import { AuditLogTable } from "./audit-log-table";
import { AccountSecurityForm } from "./account-security-form";
import { MainMenuSettingsForm } from "./MainMenuSettingsForm";
import { Building, MessageSquare, History, KeyRound, Menu } from "lucide-react";

interface SettingsTabContainerProps {
  settings: Record<string, string>;
  auditLogs: any[];
  initialTab?: "general" | "menu" | "integrations" | "security" | "audit";
  currentUser?: {
    name: string;
    email: string;
  };
}

export function SettingsTabContainer({
  settings,
  auditLogs,
  initialTab = "general",
  currentUser,
}: SettingsTabContainerProps) {
  const [activeTab, setActiveTab] = useState<"general" | "menu" | "integrations" | "security" | "audit">(
    initialTab
  );

  return (
    <div className="space-y-6">
      {/* Tabs Bar */}
      <div className="flex flex-wrap border-b border-border gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("general")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === "general"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Toyque Store Settings</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("menu")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === "menu"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Menu className="w-4 h-4 text-violet-600" />
          <span>Home Page Menu</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("integrations")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === "integrations"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <MessageSquare className="w-4 h-4 text-emerald-600" />
          <span>Channel &amp; Marketplace APIs</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("security")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === "security"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span>Password &amp; Security</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("audit")}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === "audit"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <History className="w-4 h-4" />
          <span>System Audit Logs</span>
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === "general" && <BusinessSettingsForm initialSettings={settings} />}
      {activeTab === "menu" && <MainMenuSettingsForm initialSettings={settings} />}
      {activeTab === "integrations" && <IntegrationsSettingsForm initialSettings={settings} />}
      {activeTab === "security" && <AccountSecurityForm currentUser={currentUser} />}
      {activeTab === "audit" && <AuditLogTable logs={auditLogs} />}
    </div>
  );
}
