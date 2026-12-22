import { notFound } from "next/navigation";
import { getCustomerById } from "@/services/customer.service";
import { CustomerForm } from "@/components/customers/customer-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

interface EditCustomerPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditCustomerPage({ params }: EditCustomerPageProps) {
  const { id } = await params;
  const customer = await getCustomerById(id);

  if (!customer) {
    notFound();
  }

  const initialData = {
    id: customer.id,
    fullName: customer.fullName,
    phone: customer.phone,
    whatsappNumber: customer.whatsappNumber || "",
    email: customer.email || "",
    transactionalOptIn: customer.transactionalOptIn,
    marketingOptIn: customer.marketingOptIn,
    vipCommunityJoined: customer.vipCommunityJoined,
    isBulkBuyer: customer.isBulkBuyer,
    addresses: customer.addresses.map((a) => ({
      recipientName: a.recipientName,
      phone: a.phone,
      line1: a.line1,
      line2: a.line2 || "",
      city: a.city,
      state: a.state,
      pincode: a.pincode,
      isDefault: a.isDefault,
    })),
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <Link
        href={`/customers/${customer.id}`}
        className="text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Profile
      </Link>

      <div>
        <h1 className="text-xl font-bold font-heading text-foreground">
          Edit Customer: {customer.fullName}
        </h1>
        <p className="text-xs text-muted-foreground">
          Update customer contact details, consent flags, and delivery addresses.
        </p>
      </div>

      <CustomerForm initialData={initialData} isEditing={true} />
    </div>
  );
}
