import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  User,
  Package,
  Heart,
  Truck,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  ShoppingBag,
  MessageCircle,
  FileText,
  MapPin,
} from "lucide-react";
import { SignOutButton } from "@/components/storefront/sign-out-button";
import { SavedAddressesManager } from "@/components/storefront/saved-addresses-manager";
import { CustomerOrderActions } from "@/components/storefront/customer-order-actions";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await auth();

  // If not logged in, prompt user to sign in
  if (!session?.user?.id) {
    return (
      <div className="bg-[#FAF8F4] min-h-[70vh] flex items-center justify-center py-16 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#ebdcd0] p-8 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-[#FAF6EE] text-[#460329] flex items-center justify-center mx-auto mb-4 border border-[#ebdcd0]">
            <User className="w-8 h-8" />
          </div>
          <h1 className="font-serif text-3xl text-[#2c1620] mb-2 font-normal">
            Account Portal
          </h1>
          <p className="text-xs text-[#8c6e61] mb-6 leading-relaxed">
            Sign in to view your orders, track deliveries, and manage your Toyque client profile.
          </p>
          <div className="space-y-3">
            <Link
              href="/login?callbackUrl=/account"
              className="w-full py-3 px-4 text-xs font-semibold tracking-wider uppercase text-white bg-[#460329] rounded-xl hover:bg-[#6c2348] transition-colors flex items-center justify-center gap-2 shadow-sm block text-center"
            >
              <span>Sign In / Create Account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/shop"
              className="text-xs text-[#8b3e55] hover:underline block text-center pt-2"
            >
              Continue shopping as guest &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Logged-in user
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
    },
  });

  if (!dbUser) {
    redirect("/login");
  }

  const isStaff = dbUser.role === "OWNER" || dbUser.role === "ADMIN" || dbUser.role === "STAFF";

  // Fetch only this customer's orders (Customer-Order Isolation)
  let customerOrders: any[] = [];
  let customerRecord = null;

  if (dbUser.phone || dbUser.email) {
    customerRecord = await prisma.customer.findFirst({
      where: {
        OR: [
          ...(dbUser.phone ? [{ phone: dbUser.phone.replace(/\D/g, "") }] : []),
          ...(dbUser.email ? [{ email: dbUser.email.toLowerCase() }] : []),
        ],
      },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          take: 10,
          include: {
            items: {
              include: {
                variant: {
                  include: {
                    product: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (customerRecord) {
      customerOrders = customerRecord.orders;
    }
  }

  let savedAddresses: any[] = [];
  if (customerRecord) {
    savedAddresses = await prisma.customerAddress.findMany({
      where: { customerId: customerRecord.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
  }

  return (
    <div className="bg-[#FAF8F4] min-h-screen py-12 border-b border-[#ebdcd0]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Profile Header Card */}
        <div className="bg-white rounded-2xl border border-[#ebdcd0] p-6 sm:p-8 mb-8 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#FAF6EE] text-[#460329] flex items-center justify-center border border-[#ebdcd0] text-2xl font-serif">
              {dbUser.name ? dbUser.name.charAt(0).toUpperCase() : "R"}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-serif text-2xl text-[#2c1620] font-normal">
                  {dbUser.name}
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FAF6EE] text-[#460329] border border-[#ebdcd0]">
                  {isStaff ? `${dbUser.role} Staff` : "Client Account"}
                </span>
              </div>
              <p className="text-xs text-[#8c6e61] mt-0.5">
                {dbUser.email} {dbUser.phone && `· +91 ${dbUser.phone}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isStaff && (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#460329] rounded-xl hover:bg-[#6c2348] transition-colors shadow-sm"
              >
                <Package className="w-3.5 h-3.5" />
                <span>Retail Dashboard</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            )}
            <SignOutButton />
          </div>
        </div>

        {/* Quick Navigation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Link
            href="/track-order"
            className="p-5 bg-white rounded-xl border border-[#ebdcd0] hover:border-[#460329] transition-all group flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#FAF6EE] text-[#460329] flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#2c1620] group-hover:text-[#460329]">
                  Track an Order
                </h3>
                <p className="text-[11px] text-[#8c6e61]">Dual-key AWB status</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#ba998c] group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            href="/shop?saved=1"
            className="p-5 bg-white rounded-xl border border-[#ebdcd0] hover:border-[#460329] transition-all group flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#FAF6EE] text-[#460329] flex items-center justify-center">
                <Heart className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#2c1620] group-hover:text-[#460329]">
                  Saved Favourites
                </h3>
                <p className="text-[11px] text-[#8c6e61]">View your wishlist</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#ba998c] group-hover:translate-x-1 transition-transform" />
          </Link>

          <a
            href="https://wa.me/918220431210"
            target="_blank"
            rel="noopener noreferrer"
            className="p-5 bg-white rounded-xl border border-[#ebdcd0] hover:border-[#460329] transition-all group flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#FAF6EE] text-[#075E54] flex items-center justify-center">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#2c1620] group-hover:text-[#460329]">
                  WhatsApp Care
                </h3>
                <p className="text-[11px] text-[#8c6e61]">Direct support anytime</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#ba998c] group-hover:translate-x-1 transition-transform" />
          </a>
        </div>

        {/* Customer Orders Section */}
        <div className="bg-white rounded-2xl border border-[#ebdcd0] p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between border-b border-[#ebdcd0] pb-4 mb-6">
            <div>
              <h2 className="font-serif text-xl text-[#2c1620]">My Orders</h2>
              <p className="text-xs text-[#8c6e61]">
                Completed purchases and real-time fulfillment updates
              </p>
            </div>
            <Link
              href="/shop"
              className="text-xs font-semibold text-[#460329] hover:underline inline-flex items-center gap-1"
            >
              <span>Explore catalogue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {customerOrders.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 rounded-full bg-[#FAF6EE] text-[#ba998c] flex items-center justify-center mx-auto mb-3">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg text-[#2c1620] mb-1">
                No orders yet
              </h3>
              <p className="text-xs text-[#8c6e61] max-w-sm mx-auto mb-4">
                You haven&apos;t placed any orders with this account yet. Discover handcrafted wooden toys, sensory puzzles, and playful gifts.
              </p>
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#460329] rounded-xl hover:bg-[#6c2348] transition-colors shadow-sm"
              >
                <span>Start Shopping</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {customerOrders.map((order) => {
                const totalItemCount = order.items.reduce(
                  (sum: number, it: any) => sum + it.quantity,
                  0
                );
                return (
                  <div
                    key={order.id}
                    className="p-4 rounded-xl border border-[#ebdcd0] bg-[#FAF8F4]/50 hover:bg-[#FAF8F4] transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#2c1620]">
                          {order.orderNumber}
                        </span>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {order.status}
                        </span>
                        <span className="text-[10px] text-[#8c6e61]">
                          {new Date(order.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-[#6b635b] mt-1.5">
                        {totalItemCount} {totalItemCount === 1 ? "item" : "items"}:{" "}
                        {order.items
                          .map(
                            (it: any) =>
                              it.variant?.product?.name || it.variant?.variantName || "Item"
                          )
                          .slice(0, 2)
                          .join(", ")}
                        {order.items.length > 2 && "..."}
                      </p>

                      {order.courierName && order.trackingNumber && (
                        <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-medium bg-[#FAF6EE] text-[#460329] border border-[#ebdcd0]">
                          <Truck className="w-3 h-3 text-[#B38B45]" />
                          <span>
                            {order.courierName} · AWB: <strong className="font-mono">{order.trackingNumber}</strong>
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center flex-wrap justify-end">
                      <div className="text-right">
                        <span className="block text-xs font-semibold text-[#460329]">
                          {formatCurrency(Number(order.totalAmount))}
                        </span>
                        <span className="block text-[10px] text-[#8c6e61]">
                          {order.paymentStatus}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/order-invoice/${order.orderNumber}`}
                          className="px-3 py-1.5 text-xs font-semibold text-[#2c1620] border border-[#ebdcd0] rounded-lg bg-white hover:bg-[#FAF6EE] transition-colors flex items-center gap-1 shadow-2xs"
                          title="Download official printable tax invoice"
                        >
                          <FileText className="w-3 h-3 text-[#B38B45]" />
                          <span>Invoice</span>
                        </Link>

                        <Link
                          href={`/track-order?order=${encodeURIComponent(order.orderNumber)}&phone=${encodeURIComponent(dbUser.phone || "")}`}
                          className="px-3 py-1.5 text-xs font-semibold text-[#460329] border border-[#ebdcd0] rounded-lg bg-white hover:bg-[#FAF6EE] transition-colors shadow-2xs"
                        >
                          Track
                        </Link>
                      </div>
                      <CustomerOrderActions
                        orderId={order.id}
                        orderNumber={order.orderNumber}
                        status={order.status}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-8 pt-4 border-t border-[#ebdcd0] flex items-center justify-between text-[11px] text-[#8c6e61]">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>Customer-order isolation strictly enforced</span>
            </div>
            <span>PAN-India delivery by Bluedart, Delhivery &amp; India Post</span>
          </div>
        </div>

        {/* Saved Delivery Addresses Section */}
        <div className="mt-8">
          <SavedAddressesManager initialAddresses={savedAddresses} />
        </div>
      </div>
    </div>
  );
}
