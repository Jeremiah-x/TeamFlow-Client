import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", hasError, ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          "flex h-9 w-full rounded-lg border bg-white px-3 py-1.5 text-sm text-[#20334D] placeholder:text-[#718096] transition-colors duration-150",
          "border-[#E4EAF2] hover:border-[#C9D5E4] focus:border-[#0091FF] focus:outline-none focus:ring-2 focus:ring-[#0091FF]/15",
          "disabled:cursor-not-allowed disabled:bg-[#F5F8FC] disabled:text-[#718096]",
          hasError &&
            "border-[#D9485F] focus:border-[#D9485F] focus:ring-[#D9485F]/15",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          "flex min-h-[84px] w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#20334D] placeholder:text-[#718096] transition-colors duration-150",
          "border-[#E4EAF2] hover:border-[#C9D5E4] focus:border-[#0091FF] focus:outline-none focus:ring-2 focus:ring-[#0091FF]/15",
          "disabled:cursor-not-allowed disabled:bg-[#F5F8FC] disabled:text-[#718096]",
          hasError &&
            "border-[#D9485F] focus:border-[#D9485F] focus:ring-[#D9485F]/15",
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn(
      "text-xs font-medium text-[#20334D] leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
      className
    )}
    {...props}
  />
));
Label.displayName = "Label";
