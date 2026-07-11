import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({
  className,
  variant = "primary",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-si-blue focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
        variant === "primary" && "bg-si-blue text-white hover:bg-[#26378b]",
        variant === "secondary" && "bg-si-navy text-white hover:bg-[#1b213c]",
        variant === "ghost" && "bg-white text-si-navy ring-1 ring-[#8f9bc8] hover:bg-si-sky",
        className
      )}
      {...props}
    />
  );
}
