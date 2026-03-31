import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Shield, CheckCircle2, KeyRound, Loader2, AlertCircle } from "lucide-react";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function checkUnlockToken(token: string): Promise<{ valid: boolean; message?: string }> {
  return { valid: true };
}

async function submitUnlock(token: string, newPassword?: string): Promise<{ success: boolean; passwordReset?: boolean; message?: string }> {
  const res = await fetch(`${API_BASE}/api/admin/unlock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token, newPassword: newPassword || undefined }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || "Failed to unlock");
  return data;
}

export default function AdminUnlockPage() {
  const [, navigate] = useLocation();

  const token = new URLSearchParams(window.location.search).get("token") || "";

  const [step, setStep] = useState<"loading" | "form" | "success" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [passwordReset, setPasswordReset] = useState(false);

  useEffect(() => {
    if (!token) {
      setErrorMsg("No unlock token found in the URL. Please use the link from your email.");
      setStep("error");
      return;
    }
    setStep("form");
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");

    if (newPassword && newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitUnlock(token, newPassword || undefined);
      setPasswordReset(!!result.passwordReset);
      setStep("success");
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to unlock. The link may have expired.");
      setStep("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <div className="bg-card p-8 rounded-3xl shadow-xl border border-border max-w-sm w-full text-center">

        {step === "loading" && (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="text-muted-foreground">Verifying unlock link…</p>
          </div>
        )}

        {step === "error" && (
          <div className="space-y-4">
            <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold">Link Invalid</h1>
            <p className="text-muted-foreground text-sm">{errorMsg}</p>
            <button
              onClick={() => navigate("/admin")}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors"
            >
              Back to Admin Login
            </button>
          </div>
        )}

        {step === "form" && (
          <div className="space-y-4">
            <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto">
              <KeyRound className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold">Unlock Admin Account</h1>
            <p className="text-muted-foreground text-sm">
              Your account will be unlocked. You may optionally set a new password below.
            </p>
            <form onSubmit={handleSubmit} className="space-y-3 text-left">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
                  New Password <span className="normal-case font-normal">(optional)</span>
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={e => { setNewPassword(e.target.value); setPasswordError(""); }}
                  placeholder="Leave blank to keep current password"
                  className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                />
              </div>
              {newPassword && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={e => { setConfirmPassword(e.target.value); setPasswordError(""); }}
                    placeholder="Re-enter new password"
                    className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                  />
                </div>
              )}
              {passwordError && (
                <p className="text-destructive text-sm">{passwordError}</p>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting ? "Unlocking…" : "Unlock Account"}
              </button>
            </form>
          </div>
        )}

        {step === "success" && (
          <div className="space-y-4">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold">Account Unlocked</h1>
            <p className="text-muted-foreground text-sm">
              {passwordReset
                ? "Your account has been unlocked and your password has been updated."
                : "Your account has been unlocked. You can now log in with your existing password."}
            </p>
            <button
              onClick={() => navigate("/admin")}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors"
            >
              Go to Admin Login
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
