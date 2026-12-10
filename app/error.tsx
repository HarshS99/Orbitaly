"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg items-center px-4 py-16">
      <Card className="w-full p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-[#D6A84B]" />
        <h2 className="text-xl font-bold">Something went wrong</h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {error.message || "An unexpected error occurred while loading this page."}
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Button variant="teal" onClick={() => reset()}>
            Try Again
          </Button>
          <Link href="/">
            <Button variant="outline">Return Home</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
