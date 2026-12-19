import { auth, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { ForceSignOut } from "@/components/auth/force-sign-out";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const userRecord = await getCurrentUser();

  if (!userRecord) {
    const staleSession = await auth();
    if (staleSession?.user) {
      return <ForceSignOut />;
    }
    redirect("/login");
  }

  if (userRecord.role === "CUSTOMER") {
    redirect("/account");
  }

  const user = {
    name: userRecord.name || "User",
    email: userRecord.email || "",
    role: userRecord.role || "STAFF",
  };

  const notificationCount = await prisma.outboxJob
    .count({ where: { status: "PENDING" } })
    .catch(() => 0);

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-[#FBF8F0] via-[#FAF4E7] to-[#F3EBD8] text-[#202321] overflow-hidden">
      {/* Top Bar with Brand, Search, Notifications, Profile */}
      <Topbar user={user} notificationCount={notificationCount} />

      {/* Main Workspace: Sidebar + Scrollable Viewport */}
      <div className="flex-1 flex overflow-hidden p-3 sm:p-4 lg:p-5 pb-6 gap-4 min-h-0">
        {/* White Sidebar with Warm Borders and Pale-Gold Selection */}
        <Sidebar />

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 flex flex-col overflow-y-auto rounded-2xl scrollbar-thin min-h-0">
          <div className="w-full min-w-0 max-w-[1600px] mx-auto flex-1 flex flex-col">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
