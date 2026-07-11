"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { formatCurrency } from "@/lib/utils";
import type { MonthlyPoint } from "@/lib/calculations/types";

export function ComparisonChart({ data }: { data: MonthlyPoint[] }) {
  return (
    <div className="h-[360px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 24, left: 8, bottom: 8 }}>
          <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={78}
            tickFormatter={(value) => formatCurrency(Number(value)).replace(/\s/g, "")}
          />
          <Tooltip
            formatter={(value) =>
              value == null ? "" : formatCurrency(Number(value))
            }
            labelFormatter={(label) => `Mês ${label}`}
            contentStyle={{
              borderRadius: 8,
              borderColor: "#8f9bc8",
              boxShadow: "0 12px 30px rgba(18, 22, 41, 0.14)"
            }}
          />
          <Legend />
          <Line type="monotone" dataKey="consortium" name="Consórcio" stroke="#3448a8" strokeWidth={3} dot={false} />
          <Line type="monotone" dataKey="financing" name="Financiamento" stroke="#c66a2b" strokeWidth={3} dot={false} />
          <Line type="monotone" dataKey="selic" name="Selic/CDI" stroke="#22b8a3" strokeWidth={3} dot={false} />
          <Line type="monotone" dataKey="fii" name="FIIs" stroke="#8f9bc8" strokeWidth={3} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
