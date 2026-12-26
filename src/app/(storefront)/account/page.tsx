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
} from "lucide-react";
import { SignOutButton } from "@/components/storefront/sign-out-button";
import { SavedAddressesManager } from "@/components/storefront/saved-addresses-manager";
import { ChildProfilesManager } from "@/components/storefront/ChildProfilesManager";
import { RecommendedForLittleOne } from "@/components/storefront/RecommendedForLittleOne";
import { CustomerOffersSection } from "@/components/storefront/CustomerOffersSection";
import { CustomerProfileSection } from "@/components/storefront/CustomerProfileSection";
import { AccountDashboardTabs } from "@/components/storefront/AccountDashboardTabs";
import { CustomerOrderActions } from "@/components/storefront/customer-order-actions";
import { formatCurrency } from "@/lib/utils";
import { calculateChildAge, getChildAgeSegment } from "@/lib/child-age";
import {
  formatSerializedAddress,
  isPhonePlaceholderEmail,
} from "@/services/customer-account.service";
import { getRecommendationsForChild } from "@/services/recommendation.service";
import { getCustomerOffersDashboard } from "@/services/promotion-engine.service";
import type { SavedAddressRecord } from "@/components/storefront/AddressFormModal";

export const dynamic = "force-dynamic";

export default async function AccountPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const session = await auth();
  const resolvedParams = searchParams ? await searchParams : {};
  const tabParam = resolvedParams?.tab;
  const initialTab =
    tabParam === "children" ||
    tabParam === "offers" ||
    tabParam === "addresses" ||
    tabParam === "orders" ||
    tabParam === "account"
      ? tabParam
      : "account";

  if (!session?.user?.id) {
    return (
      <div className="bg-[#EDF3FF]/40 min-h-[70vh] flex items-center justify-center py-16 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#E2E5F0] p-8 text-center shadow-sm">
          <div className="w-16 h-16 rounded-full bg-[#EDF3FF] text-[#1E2251] flex items-center justify-center mx-auto mb-4 border border-[#E2E5F0]">
            <User className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#1E2251] mb-2">
            Account Portal
          </h1>
          <p className="text-xs text-[#4A4F78] mb-6 leading-relaxed">
            Sign in or create an account to view your orders, manage child profiles, and save delivery addresses.
          </p>
          <div className="space-y-3">
            <Link
              href="/login?callbackUrl=/account"
              className="w-full py-3 px-4 text-xs font-bold tracking-wider uppercase text-[#1E2251] bg-[#FFC93C] rounded-xl hover:bg-[#F5B400] transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/register?callbackUrl=/account"
              className="w-full py-2.5 px-4 text-xs font-bold tracking-wider uppercase text-[#1E2251] bg-[#EDF3FF] rounded-xl hover:bg-[#E2E5F0] transition-colors flex items-center justify-center gap-2"
            >
              <span>Create Customer Account</span>
            </Link>
            <Link
              href="/shop"
              className="text-xs text-[#4A4F78] hover:underline block text-center pt-2"
            >
              Continue shopping as guest &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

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

  const isStaff =
    dbUser.role === "OWNER" || dbUser.role === "ADMIN" || dbUser.role === "STAFF";

  const cleanPhone = dbUser.phone ? dbUser.phone.replace(/\D/g, "") : "";
  const customerRecord = await prisma.customer.findFirst({
    where: {
      OR: [
        { userId: dbUser.id },
        ...(cleanPhone ? [{ phone: cleanPhone }] : []),
        ...(dbUser.email ? [{ email: dbUser.email.toLowerCase() }] : []),
      ],
    },
    include: {
      orders: {
        orderBy: { createdAt: "desc" },
        take: 20,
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
      addresses: {
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      },
      children: {
        orderBy: [{ dateOfBirth: "desc" }, { createdAt: "desc" }],
        include: {
          interests: {
            include: {
              category: { select: { id: true, name: true, slug: true } },
            },
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
  });

  const [interestCategories, initialRecommendations, customerOffers] = await Promise.all([
    prisma.productCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    }),
    customerRecord && customerRecord.children.length > 0
      ? getRecommendationsForChild(dbUser.id, customerRecord.children[0].id, 8).catch(
          () => null
        )
      : Promise.resolve(null),
    getCustomerOffersDashboard(dbUser.id).catch(() => ({
      available: [],
      used: [],
      expired: [],
    })),
  ]);

  const customerOrders = customerRecord?.orders ?? [];
  const savedAddresses: SavedAddressRecord[] = (customerRecord?.addresses ?? []).map(
    (addr) => formatSerializedAddress(addr)
  );
  const childProfiles = (customerRecord?.children ?? []).map((child) => {
    const age = calculateChildAge(child.dateOfBirth);
    const segment = getChildAgeSegment(child.dateOfBirth);
    return {
      id: child.id,
      childName: child.childName,
      gender: child.gender,
      dateOfBirth: child.dateOfBirth.toISOString(),
      age,
      ageSegment: {
        key: segment.key,
        label: segment.label,
        rangeLabel: segment.rangeLabel,
      },
      interests: child.interests.map((i) => i.category),
      interestCategoryIds: child.interests.map((i) => i.categoryId),
    };
  });

  const rawEmail = customerRecord?.email ?? dbUser.email;
  const profileData = {
    id: customerRecord?.id ?? dbUser.id,
    userId: dbUser.id,
    fullName: customerRecord?.fullName ?? dbUser.name,
    mobileNumber: customerRecord?.phone ?? dbUser.phone ?? "",
    email: isPhonePlaceholderEmail(rawEmail) ? "" : rawEmail,
    gender: customerRecord?.gender ?? null,
    dateOfBirth: customerRecord?.dateOfBirth
      ? customerRecord.dateOfBirth.toISOString()
      : null,
  };

  const ordersContent = (
    <div className="bg-white rounded-2xl border border-[#E2E5F0] p-6 sm:p-8 shadow-xs">
      <div className="flex items-center justify-between border-b border-[#E2E5F0] pb-4 mb-6">
        <div>
          <h2 className="text-lg font-extrabold text-[#1E2251]">My Orders</h2>
          <p className="text-xs text-[#4A4F78]">
            Completed purchases and real-time fulfillment updates
          </p>
        </div>
        <Link
          href="/shop"
          className="text-xs font-bold text-[#1E2251] hover:underline inline-flex items-center gap-1"
        >
          <span>Explore catalogue</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {customerOrders.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-12 h-12 rounded-full bg-[#EDF3FF] text-[#1E2251] flex items-center justify-center mx-auto mb-3">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h3 className="text-base font-extrabold text-[#1E2251] mb-1">
            No orders yet
          </h3>
          <p className="text-xs text-[#4A4F78] max-w-sm mx-auto mb-4">
            You haven&apos;t placed any orders with this account yet. Discover toys, sensory puzzles, and playful gifts.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#1E2251] bg-[#FFC93C] rounded-xl hover:bg-[#F5B400] transition-colors shadow-sm"
          >
            <span>Start Shopping</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {customerOrders.map((order) => {
            const totalItemCount = order.items.reduce(
              (sum, it) => sum + it.quantity,
              0
            );
            return (
              <div
                key={order.id}
                className="p-4 rounded-xl border border-[#E2E5F0] bg-[#EDF3FF]/25 hover:bg-[#EDF3FF]/45 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#1E2251]">
                      {order.orderNumber}
                    </span>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {order.status}
                    </span>
                    <span className="text-[10px] text-[#4A4F78]">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-[#4A4F78] mt-1.5">
                    {totalItemCount} {totalItemCount === 1 ? "item" : "items"}:{" "}
                    {order.items
                      .map(
                        (it) =>
                          it.variant?.product?.name ||
                          it.variant?.variantName ||
                          "Item"
                      )
                      .slice(0, 2)
                      .join(", ")}
                    {order.items.length > 2 && "..."}
                  </p>

                  {order.courierName && order.trackingNumber && (
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-medium bg-white text-[#1E2251] border border-[#E2E5F0]">
                      <Truck className="w-3 h-3 text-[#F5B400]" />
                      <span>
                        {order.courierName} · AWB:{" "}
                        <strong className="font-mono">{order.trackingNumber}</strong>
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center flex-wrap justify-end">
                  <div className="text-right">
                    <span className="block text-xs font-extrabold text-[#1E2251]">
                      {formatCurrency(Number(order.totalAmount))}
                    </span>
                    <span className="block text-[10px] text-[#4A4F78]">
                      {order.paymentStatus}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/order-invoice/${order.orderNumber}`}
                      className="px-3 py-1.5 text-xs font-bold text-[#1E2251] border border-[#E2E5F0] rounded-lg bg-white hover:bg-[#EDF3FF] transition-colors flex items-center gap-1"
                      title="Download official printable tax invoice"
                    >
                      <FileText className="w-3 h-3 text-[#F5B400]" />
                      <span>Invoice</span>
                    </Link>

                    <Link
                      href={`/track-order?order=${encodeURIComponent(order.orderNumber)}&phone=${encodeURIComponent(dbUser.phone || "")}`}
                      className="px-3 py-1.5 text-xs font-bold text-[#1E2251] border border-[#E2E5F0] rounded-lg bg-white hover:bg-[#EDF3FF] transition-colors"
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

      <div className="mt-8 pt-4 border-t border-[#E2E5F0] flex items-center justify-between text-[11px] text-[#4A4F78]">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#1FA86A]" />
          <span>Customer-order isolation strictly enforced</span>
        </div>
        <span>PAN-India delivery by Bluedart, Delhivery &amp; India Post</span>
      </div>
    </div>
  );

  return (
    <div className="bg-[#EDF3FF]/35 min-h-screen py-10 border-b border-[#E2E5F0]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Profile Header Card */}
        <div className="bg-white rounded-2xl border border-[#E2E5F0] p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#EDF3FF] text-[#1E2251] flex items-center justify-center border border-[#E2E5F0] text-2xl font-extrabold">
              {profileData.fullName ? profileData.fullName.charAt(0).toUpperCase() : "T"}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-[#1E2251]">
                  {profileData.fullName}
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFC93C]/30 text-[#1E2251]">
                  {isStaff ? `${dbUser.role} Staff` : "Customer Account"}
                </span>
              </div>
              <p className="text-xs text-[#4A4F78] mt-1">
                {profileData.email || ""}
                {profileData.email && profileData.mobileNumber && " · "}
                {profileData.mobileNumber && `+91 ${profileData.mobileNumber}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/return-gifts"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#1E2251] bg-[#FFC93C] rounded-xl hover:bg-[#F5B400] transition-colors shadow-xs"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Return Gifts</span>
            </Link>
            {isStaff && (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#1E2251] rounded-xl hover:opacity-90 transition-opacity shadow-xs"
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            href="/track-order"
            className="p-4 bg-white rounded-xl border border-[#E2E5F0] hover:border-[#1E2251] transition-all group flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#EDF3FF] text-[#1E2251] flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#1E2251]">Track an Order</h3>
                <p className="text-[11px] text-[#4A4F78]">Dual-key AWB status</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#4A4F78] group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            href="/account/wishlist"
            className="p-4 bg-white rounded-xl border border-[#E2E5F0] hover:border-[#1E2251] transition-all group flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#EDF3FF] text-[#1E2251] flex items-center justify-center">
                <Heart className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#1E2251]">Saved Favourites</h3>
                <p className="text-[11px] text-[#4A4F78]">View your wishlist</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#4A4F78] group-hover:translate-x-1 transition-transform" />
          </Link>

          <a
            href="https://wa.me/917338877619"
            target="_blank"
            rel="noopener noreferrer"
            className="p-4 bg-white rounded-xl border border-[#E2E5F0] hover:border-[#1E2251] transition-all group flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#EDF3FF] text-[#1FA86A] flex items-center justify-center">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#1E2251]">WhatsApp Care</h3>
                <p className="text-[11px] text-[#4A4F78]">Direct support anytime</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#4A4F78] group-hover:translate-x-1 transition-transform" />
          </a>
        </div>

        {/* Main Account Dashboard Tabs */}
        <AccountDashboardTabs
          initialTab={initialTab}
          counts={{
            children: childProfiles.length,
            offers: customerOffers.available.length,
            addresses: savedAddresses.length,
            orders: customerOrders.length,
          }}
          accountContent={<CustomerProfileSection initialProfile={profileData} />}
          childrenContent={
            <ChildProfilesManager
              initialChildren={childProfiles}
              availableCategories={interestCategories}
            />
          }
          offersContent={<CustomerOffersSection offers={customerOffers} />}
          addressesContent={<SavedAddressesManager initialAddresses={savedAddresses} />}
          ordersContent={ordersContent}
        />

        {/* Personalised Toy Recommendations */}
        <RecommendedForLittleOne
          childrenList={childProfiles.map((c) => ({
            id: c.id,
            childName: c.childName,
            ageFormatted: c.age.formatted,
            ageSegmentLabel: c.ageSegment.label,
          }))}
          initialData={initialRecommendations}
        />
      </div>
    </div>
  );
}
