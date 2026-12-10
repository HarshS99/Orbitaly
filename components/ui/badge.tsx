import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#102A43] text-white dark:bg-[#1a3a58]",
        teal: "bg-[#0F766E]/12 text-[#0F766E] border border-[#0F766E]/25 dark:bg-[#14968c]/20 dark:text-[#5eead4]",
        gold: "bg-[#D6A84B]/20 text-[#8a6212] border border-[#D6A84B]/40 dark:bg-[#D6A84B]/20 dark:text-[#f2cf7e]",
        neutral:
          "bg-[var(--bg-muted)] text-[var(--text-secondary)] border border-[var(--border-subtle)]",
        danger: "bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
