"use client";

import { useState, Suspense } from "react";
import Image from "next/image";
import { signIn, getSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, ArrowRight, ShieldCheck, UserCheck } from "lucide-react";
import { registerCustomerAction } from "@/actions/auth.actions";
import { toast } from "sonner";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");

  const [mode, setMode] = useState<"signin" | "register">("signin");

  // Sign In State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Register State
  const [fullName, setFullName] = useState("");
  const [registerPhone, setRegisterPhone] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);

  // Status
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Handle Login
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        email: email.toLowerCase().trim(),
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid email or password. Please verify your credentials.");
      } else {
        toast.success("Signed in successfully!");
        const session = await getSession();
        const role = (session?.user as { role?: string })?.role;

        // Honor callbackUrl if provided and safe
        if (callbackUrl && !callbackUrl.startsWith("/login")) {
          router.push(callbackUrl);
        } else if (role === "CUSTOMER") {
          router.push("/account");
        } else {
          router.push("/dashboard");
        }
        router.refresh();
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Handle Customer Registration
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const regResult = await registerCustomerAction({
        fullName: fullName.trim(),
        email: registerEmail.toLowerCase().trim(),
        phone: registerPhone.trim(),
        password: registerPassword,
      });

      if (!regResult.success) {
        setError(regResult.error || "Registration failed");
        setLoading(false);
        return;
      }

      // Auto sign in after successful registration
      const signinResult = await signIn("credentials", {
        email: registerEmail.toLowerCase().trim(),
        password: registerPassword,
        redirect: false,
      });

      if (signinResult?.error) {
        toast.success("Account created! Please sign in.");
        setMode("signin");
        setEmail(registerEmail);
      } else {
        toast.success("Welcome to Ruha Aura!");
        const destination = callbackUrl && !callbackUrl.startsWith("/login") ? callbackUrl : "/account";
        router.push(destination);
        router.refresh();
      }
    } catch {
      setError("Failed to create account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-md mx-auto">
      {/* Brand Logo Header */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-44 h-14 rounded-2xl overflow-hidden mb-3 relative bg-transparent">
          <Image
            src="/images/logo.png"
            alt="Ruha Aura"
            fill
            className="object-contain"
            priority
            sizes="176px"
          />
        </div>
        <h1 className="font-serif text-2xl text-[#2c1620] font-normal">
          {mode === "signin" ? "Welcome back" : "Join Ruha Aura"}
        </h1>
        <p className="text-xs text-[#8c6e61] mt-1">
          {mode === "signin"
            ? "Sign in to access your orders, saved favourites, or staff portal"
            : "Create your client account for seamless checkout & order tracking"}
        </p>
      </div>

      {/* Tabs Switcher: Sign In vs Create Account */}
      <div className="flex rounded-xl bg-[#FAF6EE] p-1 border border-[#ebdcd0]">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setError("");
          }}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
            mode === "signin"
              ? "bg-white text-[#460329] shadow-xs"
              : "text-[#8c6e61] hover:text-[#460329]"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("register");
            setError("");
          }}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
            mode === "register"
              ? "bg-white text-[#460329] shadow-xs"
              : "text-[#8c6e61] hover:text-[#460329]"
          }`}
        >
          Create Account
        </button>
      </div>

      {/* Card Form */}
      <div className="bg-white rounded-2xl border border-[#ebdcd0] p-6 shadow-sm">
        {error && (
          <div className="mb-4 p-3 text-xs text-rose-700 bg-rose-50 rounded-lg border border-rose-200">
            {error}
          </div>
        )}

        {mode === "signin" ? (
          /* ================= SIGN IN FORM ================= */
          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="text-xs font-semibold text-[#3e2934]"
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
                className="w-full px-3.5 py-2.5 text-xs bg-[#FAF6EE] border border-[#ebdcd0] rounded-xl focus:outline-none focus:border-[#460329] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-xs font-semibold text-[#3e2934]"
                >
                  Password
                </label>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 pr-10 text-xs bg-[#FAF6EE] border border-[#ebdcd0] rounded-xl focus:outline-none focus:border-[#460329] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 text-xs font-semibold tracking-wider uppercase text-white bg-[#460329] rounded-xl hover:bg-[#6c2348] focus:outline-none disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          /* ================= REGISTER FORM ================= */
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="fullName"
                className="text-xs font-semibold text-[#3e2934]"
              >
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Priya Sharma"
                required
                className="w-full px-3.5 py-2.5 text-xs bg-[#FAF6EE] border border-[#ebdcd0] rounded-xl focus:outline-none focus:border-[#460329] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="registerPhone"
                className="text-xs font-semibold text-[#3e2934]"
              >
                Mobile Phone (10 digits)
              </label>
              <input
                id="registerPhone"
                type="tel"
                value={registerPhone}
                onChange={(e) => setRegisterPhone(e.target.value)}
                placeholder="9876543210"
                required
                maxLength={10}
                className="w-full px-3.5 py-2.5 text-xs bg-[#FAF6EE] border border-[#ebdcd0] rounded-xl focus:outline-none focus:border-[#460329] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="registerEmail"
                className="text-xs font-semibold text-[#3e2934]"
              >
                Email Address
              </label>
              <input
                id="registerEmail"
                type="email"
                value={registerEmail}
                onChange={(e) => setRegisterEmail(e.target.value)}
                placeholder="priya@example.com"
                required
                className="w-full px-3.5 py-2.5 text-xs bg-[#FAF6EE] border border-[#ebdcd0] rounded-xl focus:outline-none focus:border-[#460329] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="registerPassword"
                className="text-xs font-semibold text-[#3e2934]"
              >
                Password (min 6 characters)
              </label>
              <div className="relative">
                <input
                  id="registerPassword"
                  type={showRegisterPassword ? "text" : "password"}
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="w-full px-3.5 py-2.5 pr-10 text-xs bg-[#FAF6EE] border border-[#ebdcd0] rounded-xl focus:outline-none focus:border-[#460329] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                  aria-label={showRegisterPassword ? "Hide password" : "Show password"}
                >
                  {showRegisterPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 text-xs font-semibold tracking-wider uppercase text-white bg-[#460329] rounded-xl hover:bg-[#6c2348] focus:outline-none disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <UserCheck className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>

      {/* Role & Security Assurance */}
      <div className="flex items-center justify-center gap-2 text-[11px] text-[#8c6e61]">
        <ShieldCheck className="w-4 h-4 text-emerald-700" />
        <span>End-to-end encrypted session with token-version invalidation</span>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="text-center py-12 text-xs text-[#8c6e61]">Loading authentication...</div>}>
      <LoginForm />
    </Suspense>
  );
}
