"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "reset">("signin");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign-in failed.");
      router.push(data.redirectTo || "/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send reset email.");
      setNotice(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7f5] p-5 text-[#111c1a]">
      <div className="w-full max-w-md rounded-3xl border border-[#d4ddd8] bg-white p-8 shadow-sm">
        <Link href="/" className="text-base font-semibold tracking-tight text-[#111c1a]">
          ManaKlinic
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">
          {mode === "signin" ? "Sign in to your hospital" : "Reset your password"}
        </h1>
        <p className="mt-1.5 text-sm text-[#4b5d58]">
          {mode === "signin"
            ? "Each account only opens its assigned hospital or the company health view."
            : "Enter your registered email to receive a password reset link."}
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-[#9e2a22]/30 bg-[#faecea] px-4 py-3 text-sm text-[#9e2a22]">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 rounded-xl border border-[#0d5c4e]/30 bg-[#e6ede9] px-4 py-3 text-sm text-[#0d5c4e]">
            {notice}
          </div>
        )}

        <form onSubmit={mode === "signin" ? handleSignIn : handleReset} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[#111c1a]">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@hospital.in"
              className="w-full rounded-xl border border-[#d4ddd8] bg-white px-3.5 py-2.5 text-sm focus:border-[#0d5c4e] focus:outline-none"
            />
          </div>

          {mode === "signin" && (
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-[#111c1a]">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-[#d4ddd8] bg-white px-3.5 py-2.5 text-sm focus:border-[#0d5c4e] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mk-btn-primary w-full py-3 text-sm disabled:opacity-60"
          >
            {loading ? "Please wait..." : mode === "signin" ? "Sign in" : "Send reset link"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs text-[#4b5d58]">
          <button
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "reset" : "signin");
              setError(null);
              setNotice(null);
            }}
            className="font-medium text-[#0d5c4e] hover:underline"
          >
            {mode === "signin" ? "Forgot password?" : "Back to sign in"}
          </button>
          <Link href="/privacy" className="hover:underline">
            Privacy notice
          </Link>
        </div>
      </div>
    </main>
  );
}
