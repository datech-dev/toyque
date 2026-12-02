import { notFound } from "next/navigation";
import { getPaymentDetails } from "@/services/payment.service";
import { PaymentReceipt } from "@/components/payments/payment-receipt";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Official Bill & Receipt | Ruha Aura",
  description: "Printable official payment receipt and tax invoice",
};

interface ReceiptPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function PaymentReceiptPage({ params }: ReceiptPageProps) {
  const { id } = await params;

  let payment: Awaited<ReturnType<typeof getPaymentDetails>>;
  try {
    payment = await getPaymentDetails(id);
  } catch {
    notFound();
  }

  return <PaymentReceipt payment={payment as any} />;
}
