
import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", error = false, ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        aria-invalid={error || undefined}
        className={cn(
          "flex h-11 w-full rounded-lg border bg-white px-3 py-2",
          "text-sm text-slate-900 placeholder:text-slate-400",
          "transition-all duration-200",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-primary focus-visible:border-primary",
          "disabled:cursor-not-allowed disabled:bg-slate-50",
          "disabled:opacity-60",
          error
            ? "border-danger focus-visible:ring-red-200"
            : "border-border",
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";
