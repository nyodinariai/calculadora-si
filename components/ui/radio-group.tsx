import * as React from "react";
import { cn } from "@/lib/utils";

type RadioGroupProps = React.HTMLAttributes<HTMLDivElement>;

export function RadioGroup({ className, ...props }: RadioGroupProps) {
  return (
    <div
      role="radiogroup"
      className={cn("grid gap-3 sm:grid-cols-2", className)}
      {...props}
    />
  );
}

type RadioGroupItemProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  label: string;
  description?: string;
};

export function RadioGroupItem({
  className,
  label,
  description,
  ...props
}: RadioGroupItemProps) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm transition hover:border-si-blue hover:bg-si-sky/60 has-[:checked]:border-si-blue has-[:checked]:bg-si-sky",
        className
      )}
    >
      <input
        type="radio"
        className="mt-1 h-4 w-4 border-slate-300 text-si-blue focus:ring-si-blue"
        {...props}
      />
      <span className="grid gap-1">
        <span className="font-semibold text-si-navy">{label}</span>
        {description ? (
          <span className="text-xs leading-5 text-slate-500">{description}</span>
        ) : null}
      </span>
    </label>
  );
}
