"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2, Mail, Lock, User, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { OrbitlyLogo } from "@/components/layout/OrbitlyLogo";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [verificationUrl, setVerificationUrl] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
      } else {
        if (data.verificationUrl) {
          setVerificationUrl(data.verificationUrl);
        }
        const loginRes = await signIn("credentials", {
          email,
          password,
          redirect: false,
        });
        if (loginRes?.error) {
          setError("Account created, but automatic sign-in failed. Please log in.");
        } else {
          setSignedIn(true);
        }
        if (!loginRes?.error && !data.verificationUrl) {
          router.push("/");
          router.refresh();
        }
      }
    } catch {
      setError("Network error creating account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader className="items-center text-center">
          <OrbitlyLogo className="mb-2 h-11 w-11" />
          <CardTitle className="text-2xl">Create your Orbitly account</CardTitle>
          <CardDescription>
            Save news briefings, compute & store Kundli charts, and manage smart digests.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {verificationUrl ? (
            <div className="space-y-3 rounded-xl border border-[#0F766E]/30 bg-[#0F766E]/10 p-4 text-sm">
              <div className="flex items-center gap-2 font-semibold text-[#0F766E] dark:text-[#5eead4]">
                <CheckCircle2 className="h-5 w-5" />
                <span>{signedIn ? "Account created & signed in!" : "Account created!"}</span>
              </div>
              <p className="text-xs text-[var(--text-main)]">
                Email delivery is not configured in this environment. Click below to verify your email address:
              </p>
              <Button asChild variant="teal" className="w-full">
                <Link href={verificationUrl}>Verify Email Address</Link>
              </Button>
              <Link href="/" className="block text-center text-xs text-[var(--text-secondary)] hover:underline">
                Continue to Home →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="signup-name" className="text-xs font-semibold">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                  <Input
                    id="signup-name"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signup-email" className="text-xs font-semibold">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                  <Input
                    id="signup-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signup-password" className="text-xs font-semibold">
                  Password (minimum 8 characters)
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                  <Input
                    id="signup-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-9"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
                  {error}
                </p>
              )}

              <Button type="submit" variant="teal" className="w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  "Create Account"
                )}
              </Button>
            </form>
          )}

          <p className="text-center text-xs text-[var(--text-secondary)]">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-[#0F766E] hover:underline dark:text-[#5eead4]">
              Log in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
