import * as React from "react";
import { cn } from "@/lib/utils";

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        "h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-si-ink outline-none transition focus:border-si-blue focus:ring-2 focus:ring-si-blue/20",
        props.className
      )}
    />
  );
}
