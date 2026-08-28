"use client";

import { forwardRef, useId, type TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  description?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, description, error, id, label, ...props }, ref) => {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const descriptionId = description ? `${textareaId}-description` : undefined;
    const errorId = error ? `${textareaId}-error` : undefined;

    return (
      <div className="grid gap-2">
        {label ? (
          <label htmlFor={textareaId} className="text-sm font-semibold text-[var(--text-primary)]">
            {label}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={textareaId}
          className={cn(
            "min-h-28 w-full resize-y rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-3 text-base text-[var(--text-primary)] shadow-[var(--shadow-control)] outline-none placeholder:text-[var(--text-muted)] focus-visible:border-[var(--brand-primary)] focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-page)] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm",
            error && "border-[var(--danger)]",
            className,
          )}
          aria-describedby={[descriptionId, errorId].filter(Boolean).join(" ") || undefined}
          aria-invalid={Boolean(error) || undefined}
          {...props}
        />
        {description ? (
          <p id={descriptionId} className="text-[13px] leading-5 text-[var(--text-secondary)]">
            {description}
          </p>
        ) : null}
        {error ? (
          <p id={errorId} className="text-[13px] leading-5 text-[var(--danger)]">
            {error}
          </p>
        ) : null}
      </div>
    );
  },
);
Textarea.displayName = "Textarea";
