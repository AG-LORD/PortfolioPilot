"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AUTH_INPUT, AuthField, AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/primitives";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmedPassword, setConfirmedPassword] = useState("");
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecoveryReady(true);
    });
    return () => subscription.subscription.unsubscribe();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (!recoveryReady) {
      setError("Open this page using the newest password-reset link from your email.");
      return;
    }
    if (password.length < 12) {
      setError("Use a password of at least 12 characters.");
      return;
    }
    if (password !== confirmedPassword) {
      setError("The passwords do not match.");
      return;
    }
    setSubmitting(true);
    const { error: updateError } = await createClient().auth.updateUser({ password });
    if (updateError) {
      setError("Your password could not be changed. Request a new reset link and try again.");
      setSubmitting(false);
      return;
    }
    setMessage("Password updated. Redirecting to your dashboard…");
    window.setTimeout(() => router.replace("/dashboard"), 800);
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Use a password of at least 12 characters."
      footer={
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Back to log in
        </Link>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <AuthField label="New password">
          <input className={AUTH_INPUT} type="password" autoComplete="new-password" minLength={12} required value={password} onChange={(event) => setPassword(event.target.value)} />
        </AuthField>
        <AuthField label="Confirm new password">
          <input className={AUTH_INPUT} type="password" autoComplete="new-password" minLength={12} required value={confirmedPassword} onChange={(event) => setConfirmedPassword(event.target.value)} />
        </AuthField>
        {error && <Notice tone="error">{error}</Notice>}
        {message && <Notice tone="success">{message}</Notice>}
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? "Updating…" : "Update password"}
        </Button>
      </form>
    </AuthShell>
  );
}
