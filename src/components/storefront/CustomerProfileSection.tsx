"use client";

import { useState, useTransition } from "react";
import { signOut } from "next-auth/react";
import { User, Lock, Eye, EyeOff, Loader2, CheckCircle2, Edit2 } from "lucide-react";
import { toast } from "sonner";
import { updateCustomerProfileAction } from "@/actions/customer-account.actions";
import { changeOwnPasswordAction } from "@/actions/auth.actions";
import { isStrongPassword } from "@/lib/password";
import { PasswordStrengthChecklist } from "@/components/shared/password-strength-checklist";

export interface CustomerProfileData {
  id: string;
  userId: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  gender: "MALE" | "FEMALE" | "PREFER_NOT_TO_SAY" | null;
  dateOfBirth: string | Date | null;
}

interface CustomerProfileSectionProps {
  initialProfile: CustomerProfileData;
}

function formatGenderLabel(g: CustomerProfileData["gender"]): string {
  if (g === "MALE") return "Male";
  if (g === "FEMALE") return "Female";
  if (g === "PREFER_NOT_TO_SAY") return "Prefer not to say";
  return "Not specified";
}

function toDateInputValue(d: string | Date | null | undefined): string {
  if (!d) return "";
  const dateObj = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(dateObj.getTime())) return "";
  return dateObj.toISOString().split("T")[0];
}

export function CustomerProfileSection({
  initialProfile,
}: CustomerProfileSectionProps) {
  const [profile, setProfile] = useState<CustomerProfileData>(initialProfile);
  const [isEditing, setIsEditing] = useState(false);

  // Edit Profile State
  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [mobileNumber, setMobileNumber] = useState(initialProfile.mobileNumber);
  const [email, setEmail] = useState(initialProfile.email);
  const [gender, setGender] = useState<"" | "MALE" | "FEMALE" | "PREFER_NOT_TO_SAY">(
    initialProfile.gender || ""
  );
  const [dateOfBirth, setDateOfBirth] = useState(toDateInputValue(initialProfile.dateOfBirth));
  const [profileError, setProfileError] = useState("");
  const [isSavingProfile, startSavingProfile] = useTransition();

  // Change Password State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [isSavingPassword, startSavingPassword] = useTransition();

  const todayIso = new Date().toISOString().split("T")[0];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError("");

    startSavingProfile(async () => {
      const res = await updateCustomerProfileAction({
        fullName: fullName.trim(),
        mobileNumber: mobileNumber.trim(),
        email: email.trim().toLowerCase(),
        gender: gender || null,
        dateOfBirth: dateOfBirth || null,
      });

      if (!res.success || !res.data) {
        setProfileError(res.error || "Failed to update profile.");
        return;
      }

      setProfile({
        ...profile,
        fullName: res.data.fullName,
        mobileNumber: res.data.mobileNumber,
        email: res.data.email,
        gender: res.data.gender,
        dateOfBirth: res.data.dateOfBirth,
      });
      setIsEditing(false);

      if (res.data.emailChanged) {
        toast.success("Profile updated! Please sign in again with your new email.");
        await signOut({ callbackUrl: "/login" });
        return;
      }

      toast.success("Personal information updated!");
    });
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");

    if (!currentPassword) {
      setPasswordError("Please enter your current password.");
      return;
    }
    if (!isStrongPassword(newPassword)) {
      setPasswordError("New password must meet all strength requirements.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    startSavingPassword(async () => {
      const res = await changeOwnPasswordAction({
        currentPassword,
        newPassword,
      });

      if (!res.success) {
        setPasswordError(res.error || "Failed to change password.");
        return;
      }

      toast.success("Password updated! Please sign in again for your security.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      await signOut({ callbackUrl: "/login" });
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Personal Information Card */}
      <div className="bg-white rounded-2xl border border-[#E2E5F0] p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-[#E2E5F0]">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#F5B400]" />
            <div>
              <h2 className="text-lg font-extrabold text-[#1E2251]">
                Personal Information
              </h2>
              <p className="text-xs text-[#4A4F78]">
                Manage your name, contact details, and personal preferences.
              </p>
            </div>
          </div>

          {!isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#1E2251] bg-[#EDF3FF] hover:bg-[#FFC93C] rounded-xl transition-colors cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>

        {!isEditing ? (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3 rounded-xl bg-[#EDF3FF]/40 border border-[#E2E5F0]">
              <dt className="text-[#4A4F78] font-medium">Full Name</dt>
              <dd className="text-sm font-bold text-[#1E2251] mt-0.5">{profile.fullName}</dd>
            </div>
            <div className="p-3 rounded-xl bg-[#EDF3FF]/40 border border-[#E2E5F0]">
              <dt className="text-[#4A4F78] font-medium">Mobile Number</dt>
              <dd className="text-sm font-bold text-[#1E2251] mt-0.5">
                {profile.mobileNumber ? `+91 ${profile.mobileNumber}` : "Not set"}
              </dd>
            </div>
            <div className="p-3 rounded-xl bg-[#EDF3FF]/40 border border-[#E2E5F0] sm:col-span-2">
              <dt className="text-[#4A4F78] font-medium">Email Address</dt>
              <dd className="text-sm font-bold text-[#1E2251] mt-0.5">
                {profile.email || "Not provided"}
              </dd>
            </div>
            <div className="p-3 rounded-xl bg-[#EDF3FF]/40 border border-[#E2E5F0]">
              <dt className="text-[#4A4F78] font-medium">Gender</dt>
              <dd className="text-sm font-bold text-[#1E2251] mt-0.5">
                {formatGenderLabel(profile.gender)}
              </dd>
            </div>
            <div className="p-3 rounded-xl bg-[#EDF3FF]/40 border border-[#E2E5F0]">
              <dt className="text-[#4A4F78] font-medium">Date of Birth</dt>
              <dd className="text-sm font-bold text-[#1E2251] mt-0.5">
                {profile.dateOfBirth
                  ? new Date(profile.dateOfBirth).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "Not specified"}
              </dd>
            </div>
          </dl>
        ) : (
          <form onSubmit={handleSaveProfile} className="space-y-4">
            {profileError && (
              <div className="p-3 rounded-xl bg-[#FFF2F1] border border-[#FECACA] text-[#C0392B] text-xs font-medium">
                {profileError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                Full Name <span className="text-[#E8473D]">*</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Mobile Number <span className="text-[#E8473D]">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Email Address <span className="text-[#4A4F78] font-normal">(Optional)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) =>
                    setGender(e.target.value as "" | "MALE" | "FEMALE" | "PREFER_NOT_TO_SAY")
                  }
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251] bg-white"
                >
                  <option value="">Not specified</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E2251] mb-1">
                  Date of Birth
                </label>
                <input
                  type="date"
                  max={todayIso}
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setProfileError("");
                  setFullName(profile.fullName);
                  setMobileNumber(profile.mobileNumber);
                  setEmail(profile.email);
                  setGender(profile.gender || "");
                  setDateOfBirth(toDateInputValue(profile.dateOfBirth));
                }}
                className="px-4 py-2 text-xs font-bold text-[#4A4F78] bg-[#EDF3FF]/60 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingProfile}
                className="px-5 py-2 text-xs font-bold text-[#1E2251] bg-[#FFC93C] hover:bg-[#F5B400] rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isSavingProfile ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Change Password Card */}
      <div className="bg-white rounded-2xl border border-[#E2E5F0] p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2 pb-4 border-b border-[#E2E5F0]">
          <Lock className="w-5 h-5 text-[#F5B400]" />
          <div>
            <h2 className="text-lg font-extrabold text-[#1E2251]">
              Change Password
            </h2>
            <p className="text-xs text-[#4A4F78]">
              Updating your password signs out active sessions across all devices.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          {passwordError && (
            <div className="p-3 rounded-xl bg-[#FFF2F1] border border-[#FECACA] text-[#C0392B] text-xs font-medium">
              {passwordError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#1E2251] mb-1">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full px-3 py-2 pr-10 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251]"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4A4F78]"
                aria-label={showCurrent ? "Hide password" : "Show password"}
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E2251] mb-1">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Create a strong new password"
                className="w-full px-3 py-2 pr-10 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251]"
              />
              <button
                type="button"
                onClick={() => setShowNew((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4A4F78]"
                aria-label={showNew ? "Hide password" : "Show password"}
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <PasswordStrengthChecklist password={newPassword} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E2251] mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full px-3 py-2 text-sm border border-[#E2E5F0] rounded-xl text-[#1E2251]"
            />
          </div>

          <button
            type="submit"
            disabled={isSavingPassword}
            className="w-full py-2.5 px-4 text-xs font-bold text-white bg-[#1E2251] hover:opacity-90 rounded-xl transition-opacity flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isSavingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Update Password</span>
          </button>
        </form>
      </div>
    </div>
  );
}
