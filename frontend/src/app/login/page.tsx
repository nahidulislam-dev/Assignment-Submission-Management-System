"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth, ApiError } from "@/lib/auth-context";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(usernameOrEmail, password);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.status === 401 ? "Incorrect email or password." : err.message);
      } else {
        setError("Could not reach the server. Is the API running?");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="font-data text-xs uppercase tracking-[0.3em] text-brass">
            SchoolERP
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink">
            Assignment Register
          </h1>
          <p className="mt-2 text-sm text-ink-soft">
            Sign in to view, submit, or grade assignments.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="border border-paper-line bg-white/60 p-6 shadow-sm"
        >
          <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
            Email or username
          </label>
          <input
            type="text"
            required
            value={usernameOrEmail}
            onChange={(e) => setUsernameOrEmail(e.target.value)}
            className="mt-1 mb-4 w-full border border-paper-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            placeholder="teacher@schoolerp.com"
          />

          <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 mb-4 w-full border border-paper-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            placeholder="••••••••"
          />

          {error && (
            <p className="mb-4 border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-ink py-2.5 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="mt-6 border border-paper-line bg-brass-soft/40 px-4 py-3 text-xs text-ink-soft">
          <p className="mb-1 font-medium text-ink">Demo accounts</p>
          <p>Admin — admin@schoolerp.com / Admin@123</p>
          <p>Teacher — teacher@schoolerp.com / Teacher@123</p>
          <p>Student — student@schoolerp.com / Student@123</p>
        </div>
      </div>
    </div>
  );
}
