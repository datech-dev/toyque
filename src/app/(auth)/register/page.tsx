"use client";

import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ShieldCheck, ArrowLeft } from "lucide-react";
import { CustomerRegistrationForm } from "@/components/auth/CustomerRegistrationForm";

function RegisterPageInner() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");

  return (
    <div className="min-h-screen bg-[#EDF3FF]/45 flex flex-col justify-center py-10 px-4">
      <div className="w-full max-w-lg mx-auto">
        <div className="mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A4F78] hover:text-[#1E2251]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to TOYQUE Storefront</span>
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E5F0] shadow-sm p-6 sm:p-8">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center mb-3">
              <Image
                src="/images/logo.png"
                alt="TOYQUE"
                width={130}
                height={44}
                className="h-10 w-auto object-contain"
                priority
              />
            </div>
            <h1 className="text-2xl font-extrabold text-[#1E2251]">
              Create Your TOYQUE Account
            </h1>
            <p className="text-xs text-[#4A4F78] mt-1">
              Save delivery addresses, manage child profiles, and track your toy orders.
            </p>
          </div>

          <CustomerRegistrationForm callbackUrl={callbackUrl} />

          <div className="mt-6 pt-5 border-t border-[#E2E5F0] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-[#4A4F78]">
              Already have an account?{" "}
              <Link
                href={
                  callbackUrl
                    ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
                    : "/login"
                }
                className="font-bold text-[#1E2251] hover:underline"
              >
                Sign In
              </Link>
            </span>

            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#1FA86A] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Encrypted &amp; Secure</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-[#4A4F78]">
          Loading registration...
        </div>
      }
    >
      <RegisterPageInner />
    </Suspense>
  );
}
