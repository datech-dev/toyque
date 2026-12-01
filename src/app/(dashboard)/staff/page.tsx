import { getStaffList } from "@/services/staff.service";
import { StaffTable } from "@/components/staff/staff-table";
import { UserCog } from "lucide-react";
import { UserRole } from "@prisma/client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Staff Administration & RBAC | Ruha Aura",
};

interface StaffPageProps {
  searchParams: Promise<{
    role?: string;
    search?: string;
  }>;
}

export default async function StaffPage({ searchParams }: StaffPageProps) {
  const params = await searchParams;

  const staffList = await getStaffList({
    role: params.role as UserRole | undefined,
    search: params.search,
  });

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold font-heading text-foreground flex items-center gap-2">
          <UserCog className="w-6 h-6 text-primary" />
          Staff Accounts &amp; Access Control
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage system accounts and roles (Owner, Admin, Staff). Changing roles or status immediately invalidates active sessions via token_version.
        </p>
      </div>

      {/* Staff Table */}
      <StaffTable staff={staffList as any} />
    </div>
  );
}
