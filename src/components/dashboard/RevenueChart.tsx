"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useRevenue } from "@/hooks/useRoller";

export function RevenueChart() {
  const { data, isLoading } = useRevenue();

  if (isLoading)
    return (
      <div
        style={{
          height: 240,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--color-text-secondary)",
          fontSize: 13,
        }}
      >
        Loading...
      </div>
    );

  const chartData = data?.byDay.map((d) => ({
    date: d.date.slice(5), // MM-DD
    amount: Math.round(d.amount),
  }));

  const tickColor = getComputedStyle(document.documentElement)
    .getPropertyValue("--color-text-secondary")
    .trim();

  return (
    <div
      style={{
        background: "var(--color-background-primary)",
        border: "0.5px solid var(--color-border-tertiary)",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "24px",
      }}
    >
      <p style={{ fontSize: "13px", fontWeight: 500, marginBottom: "16px" }}>
        Daily revenue (AUD) — last 30 days
      </p>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#1D9E75" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#1D9E75" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--color-border-tertiary)"
          />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
            tickLine={false}
            interval={4}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
          />
          <Tooltip
            formatter={(value) =>
              new Intl.NumberFormat("en-AU", {
                style: "currency",
                currency: "AUD",
                maximumFractionDigits: 0,
              }).format(Number(value))
            }
            contentStyle={{
              fontSize: 12,
              border: "0.5px solid var(--color-border-tertiary)",
              borderRadius: 8,
            }}
          />
          <Area
            type="monotone"
            dataKey="amount"
            stroke="#1D9E75"
            strokeWidth={2}
            fill="url(#revenueGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
