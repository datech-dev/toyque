import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const user = {
    name: session.user.name || "User",
    email: session.user.email || "",
    role: (session.user as { role?: string }).role || "STAFF",
  };

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-[#FBF8F0] via-[#FAF4E7] to-[#F3EBD8] text-[#202321] overflow-hidden">
      {/* Top Bar with Brand, Search, Notifications, Profile */}
      <Topbar user={user} />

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
