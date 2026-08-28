import { cva, type VariantProps } from "class-variance-authority";
import type { LucideIcon } from "lucide-react";
import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

const tagVariants = cva(
  "inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
  {
    variants: {
      status: {
        neutral: "bg-[var(--bg-surface-soft)] text-[var(--text-secondary)]",
        success: "bg-[var(--brand-soft)] text-[var(--brand-primary)]",
        milestone: "bg-[var(--gold-100)] text-[var(--gold-600)]",
        belief: "bg-[var(--blue-100)] text-[var(--blue-500)]",
        correction: "bg-[var(--coral-100)] text-[var(--coral-500)]",
        worldline: "bg-[var(--violet-100)] text-[var(--violet-600)]",
      },
    },
    defaultVariants: {
      status: "neutral",
    },
  },
);

export interface TagProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof tagVariants> {
  icon?: LucideIcon;
}

export function Tag({ children, className, icon: Icon, status, ...props }: TagProps) {
  return (
    <span
      role={status && status !== "neutral" ? "status" : undefined}
      className={cn(tagVariants({ status }), className)}
      {...props}
    >
      {Icon ? <Icon aria-hidden="true" className="size-3.5" /> : null}
      {children}
    </span>
  );
}

export { tagVariants };
