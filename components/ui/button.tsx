"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "navy"
  | "ghost"
  | "danger"
  | "link";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#0091FF] text-white hover:bg-[#007EE0] active:bg-[#006EC7] shadow-xs border border-transparent",
  secondary:
    "bg-white text-[#20334D] border border-[#E4EAF2] hover:bg-[#F5F8FC] hover:border-[#CFD9E6] shadow-2xs",
  navy: "bg-[#113264] text-white hover:bg-[#17407E] active:bg-[#0E2850] shadow-xs border border-transparent",
  ghost:
    "bg-transparent text-[#20334D] hover:bg-[#EAF5FF] hover:text-[#113264] border border-transparent",
  danger:
    "bg-[#D9485F] text-white hover:bg-[#C2394F] active:bg-[#AD2F43] shadow-xs border border-transparent",
  link: "bg-transparent text-[#0091FF] hover:underline border border-transparent p-0 h-auto",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
  md: "h-9 px-4 text-sm rounded-lg gap-2",
  lg: "h-10 px-5 text-sm rounded-lg gap-2",
  icon: "h-9 w-9 rounded-lg p-0 justify-center",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      type = "button",
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-colors duration-150 cursor-pointer disabled:opacity-55 disabled:pointer-events-none select-none whitespace-nowrap",
          variantClasses[variant],
          variant !== "link" && sizeClasses[size],
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
