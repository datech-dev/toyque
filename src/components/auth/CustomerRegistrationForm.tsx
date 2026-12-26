"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { isStrongPassword } from "@/lib/password";
import { PasswordStrengthChecklist } from "@/components/shared/password-strength-checklist";
import { normalizeMobileNumber } from "@/lib/validations/customer-account";

interface CustomerRegistrationFormProps {
  callbackUrl?: string | null;
  onSwitchToSignIn?: () => void;
}

interface FieldErrors {
  fullName?: string;
  mobileNumber?: string;
  email?: string;
  password?: string;
  dateOfBirth?: string;
}

export function CustomerRegistrationForm({
  callbackUrl,
  onSwitchToSignIn,
}: CustomerRegistrationFormProps) {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [gender, setGender] = useState<"" | "MALE" | "FEMALE" | "PREFER_NOT_TO_SAY">("");
  const [dateOfBirth, setDateOfBirth] = useState("");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const todayIso = new Date().toISOString().split("T")[0];

  const validateFields = (): boolean => {
    const errors: FieldErrors = {};
    if (fullName.trim().length < 2) {
      errors.fullName = "Full name must be at least 2 characters.";
    }
    const cleanPhone = normalizeMobileNumber(mobileNumber);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      errors.mobileNumber = "Enter a valid 10-digit Indian mobile number.";
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (!isStrongPassword(password)) {
      errors.password = "Password must meet all security requirements below.";
    }
    if (dateOfBirth) {
      const dob = new Date(dateOfBirth);
      if (Number.isNaN(dob.getTime()) || dob > new Date()) {
        errors.dateOfBirth = "Date of birth cannot be in the future.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!validateFields()) return;

    setLoading(true);
    try {
      const res = await fetch("/api/customers/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          mobileNumber: mobileNumber.trim(),
          email: email.trim() ? email.trim().toLowerCase() : null,
          password,
          gender: gender || null,
          dateOfBirth: dateOfBirth || null,
        }),
      });

      const payload = await res.json();
      if (!res.ok || !payload.success) {
        setFormError(
          payload?.error?.message || payload?.error || "Registration failed. Please check your details."
        );
        return;
      }

      const signinResult = await signIn("credentials", {
        email: email.trim()
          ? email.trim().toLowerCase()
          : normalizeMobileNumber(mobileNumber),
        password,
        redirect: false,
      });

      if (signinResult?.error) {
        toast.success("Account created! Please sign in.");
        if (onSwitchToSignIn) {
          onSwitchToSignIn();
        } else {
          router.push("/login");
        }
        return;
      }

      toast.success("Welcome to TOYQUE! Your account is ready.");
      const destination =
        callbackUrl && !callbackUrl.startsWith("/login") && !callbackUrl.startsWith("/register")
          ? callbackUrl
          : "/account";
      router.push(destination);
      router.refresh();
    } catch {
      setFormError("Unable to create your account right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {formError && (
        <div
          role="alert"
          className="p-3 bg-[#FFF2F1] border border-[#FECACA] text-[#C0392B] text-xs rounded-xl font-medium"
        >
          {formError}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-[#1E2251] mb-1.5">
          Full Name <span className="text-[#E8473D]">*</span>
        </label>
        <input
          type="text"
          required
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
          }}
          placeholder="e.g., Ananya Sharma"
          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E5F0] rounded-xl text-[#1E2251] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#FFC93C] focus:border-[#1E2251]"
        />
        {fieldErrors.fullName && (
          <p className="text-[11px] text-[#C0392B] mt-1">{fieldErrors.fullName}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-semibold text-[#1E2251] mb-1.5">
            Mobile Number <span className="text-[#E8473D]">*</span>
          </label>
          <input
            type="tel"
            required
            value={mobileNumber}
            onChange={(e) => {
              setMobileNumber(e.target.value);
              if (fieldErrors.mobileNumber) setFieldErrors((p) => ({ ...p, mobileNumber: undefined }));
            }}
            placeholder="10-digit mobile"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E5F0] rounded-xl text-[#1E2251] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#FFC93C] focus:border-[#1E2251]"
          />
          {fieldErrors.mobileNumber && (
            <p className="text-[11px] text-[#C0392B] mt-1">{fieldErrors.mobileNumber}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1E2251] mb-1.5">
            Email Address <span className="text-[#4A4F78] font-normal">(Optional)</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
            }}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E5F0] rounded-xl text-[#1E2251] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#FFC93C] focus:border-[#1E2251]"
          />
          {fieldErrors.email && (
            <p className="text-[11px] text-[#C0392B] mt-1">{fieldErrors.email}</p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#1E2251] mb-1.5">
          Password <span className="text-[#E8473D]">*</span>
        </label>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
            }}
            placeholder="Create a strong password"
            className="w-full px-3.5 py-2.5 pr-10 text-sm bg-white border border-[#E2E5F0] rounded-xl text-[#1E2251] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#FFC93C] focus:border-[#1E2251]"
          />
          <button
            type="button"
            onClick={() => setShowPassword((p) => !p)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4A4F78] hover:text-[#1E2251]"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {fieldErrors.password && (
          <p className="text-[11px] text-[#C0392B] mt-1">{fieldErrors.password}</p>
        )}
        <PasswordStrengthChecklist password={password} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-semibold text-[#1E2251] mb-1.5">
            Gender <span className="text-[#4A4F78] font-normal">(Optional)</span>
          </label>
          <select
            value={gender}
            onChange={(e) =>
              setGender(e.target.value as "" | "MALE" | "FEMALE" | "PREFER_NOT_TO_SAY")
            }
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C] focus:border-[#1E2251]"
          >
            <option value="">Select gender</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1E2251] mb-1.5">
            Date of Birth <span className="text-[#4A4F78] font-normal">(Optional)</span>
          </label>
          <input
            type="date"
            max={todayIso}
            value={dateOfBirth}
            onChange={(e) => {
              setDateOfBirth(e.target.value);
              if (fieldErrors.dateOfBirth) setFieldErrors((p) => ({ ...p, dateOfBirth: undefined }));
            }}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E2E5F0] rounded-xl text-[#1E2251] focus:outline-none focus:ring-2 focus:ring-[#FFC93C] focus:border-[#1E2251]"
          />
          {fieldErrors.dateOfBirth && (
            <p className="text-[11px] text-[#C0392B] mt-1">{fieldErrors.dateOfBirth}</p>
          )}
        </div>
      </div>

      <p className="text-[11px] text-[#4A4F78] leading-relaxed">
        By creating an account, you agree to TOYQUE&apos;s{" "}
        <Link href="/terms" className="font-semibold text-[#1E2251] underline hover:text-[#4A4F78]">
          Terms &amp; Conditions
        </Link>{" "}
        and{" "}
        <Link
          href="/privacy-policy"
          className="font-semibold text-[#1E2251] underline hover:text-[#4A4F78]"
        >
          Privacy Policy
        </Link>
        .
      </p>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 px-4 text-sm font-bold text-[#1E2251] bg-[#FFC93C] hover:bg-[#F5B400] rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Creating Account...</span>
          </>
        ) : (
          <>
            <span>Create Customer Account</span>
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </button>
    </form>
  );
}
