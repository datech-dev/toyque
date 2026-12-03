"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { changeOwnPasswordAction, updateOwnProfileAction } from "@/actions/auth.actions";
import { isStrongPassword } from "@/lib/password";
import { PasswordStrengthChecklist } from "@/components/shared/password-strength-checklist";
import { Card, CardContent } from "@/components/ui/card";
import { KeyRound, Eye, EyeOff, Loader2, ShieldCheck, UserCog, MailCheck } from "lucide-react";
import { toast } from "sonner";

interface AccountSecurityFormProps {
  currentUser?: {
    name: string;
    email: string;
  };
}

export function AccountSecurityForm({ currentUser }: AccountSecurityFormProps) {
  // Profile State
  const [name, setName] = useState(currentUser?.name || "");
  const [email, setEmail] = useState(currentUser?.email || "");
  const [savingProfile, setSavingProfile] = useState(false);

  // Password State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Display name must be at least 2 characters.");
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateOwnProfileAction({
        name: name.trim(),
        email: email.trim().toLowerCase(),
      });

      if (!res.success) {
        toast.error(res.error || "Could not update profile.");
        return;
      }

      toast.success("Profile updated! Please sign in again so your updated details take effect.");
      await signOut({ callbackUrl: "/login" });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isStrongPassword(newPassword)) {
      toast.error("Please meet all strong password requirements.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await changeOwnPasswordAction({
        currentPassword,
        newPassword,
      });

      if (!res.success) {
        toast.error(res.error || "Could not update password.");
        return;
      }

      toast.success("Password updated! Signing you out so your new session takes effect.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      await signOut({ callbackUrl: "/login" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Edit Display Name & Login Email */}
      <Card className="border border-border/60">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <UserCog className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold font-heading text-foreground">
                Edit Display Name &amp; Login Email
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Update your account username and verified login email address.
              </p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-foreground mb-1">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
                placeholder="Ruha Aura"
                className="w-full p-2.5 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-1">Login Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="ruhaaura.store@gmail.com"
                className="w-full p-2.5 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-900 dark:text-blue-200 flex items-start gap-2">
              <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Email domains are verified against live DNS MX records so mistyped or unconfigured domains are blocked before saving.
              </span>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
            >
              {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Profile &amp; Re-Sign In</span>
            </button>
          </form>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card className="border border-border/60">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold font-heading text-foreground">
                Change Your Account Password
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Updating your password immediately revokes all older active sessions across devices.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-foreground mb-1">Current Password</label>
              <div className="relative">
                <input
                  type={showCurrent ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full p-2.5 pr-10 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showCurrent ? "Hide current password" : "Show current password"}
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-1">New Strong Password</label>
              <div className="relative">
                <input
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  className="w-full p-2.5 pr-10 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showNew ? "Hide new password" : "Show new password"}
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <PasswordStrengthChecklist password={newPassword} />
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
                className="w-full p-2.5 rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Protected with bcrypt (cost 12) and automatic session token revocation.</span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Update Password</span>
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
