"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { getPasswordChecks } from "@/lib/password";

interface PasswordStrengthChecklistProps {
  password: string;
}

const RULES: Array<{ key: keyof ReturnType<typeof getPasswordChecks>; label: string }> = [
  { key: "minLength", label: "At least 8 characters" },
  { key: "hasUppercase", label: "One uppercase letter (A-Z)" },
  { key: "hasLowercase", label: "One lowercase letter (a-z)" },
  { key: "hasNumber", label: "One number (0-9)" },
  { key: "hasSpecial", label: "One special character (!@#$%)" },
];

export function PasswordStrengthChecklist({ password }: PasswordStrengthChecklistProps) {
  const checks = getPasswordChecks(password);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1.5">
      {RULES.map((rule) => {
        const passed = checks[rule.key];
        return (
          <div
            key={rule.key}
            className={`flex items-center gap-1.5 text-[11px] ${
              passed ? "text-emerald-700 dark:text-emerald-400 font-medium" : "text-muted-foreground"
            }`}
          >
            {passed ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <Circle className="w-3.5 h-3.5 opacity-45 shrink-0" />
            )}
            <span>{rule.label}</span>
          </div>
        );
      })}
    </div>
  );
}

