import React from "react";
import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg items-center px-4 py-16">
      <Card className="w-full p-8 text-center">
        <Compass className="mx-auto mb-3 h-10 w-10 text-[#0F766E]" />
        <h1 className="font-serif text-3xl">Page Not Found</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          The page or shared report you requested does not exist or is no longer public.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Button asChild variant="teal">
            <Link href="/">Back to Home</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/news">Browse News</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
