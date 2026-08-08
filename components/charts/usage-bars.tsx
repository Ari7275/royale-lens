"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import { EmptyChart } from "@/components/charts/empty-chart";

type Row = {
  name: string;
  usageRate: number;
  count?: number;
};

export function UsageBars({ data }: { data: Row[] }) {
  if (!data.length) return <EmptyChart />;

  const series = data.map((row) => ({
    name: row.name,
    usage: Number(((row.usageRate <= 1 ? row.usageRate * 100 : row.usageRate)).toFixed(1)),
  }));

  const height = Math.max(220, series.length * 28);

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={series}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
        >
          <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
          <XAxis
            type="number"
            domain={[0, 100]}
            tickFormatter={(v) => `${v}%`}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--text-muted)", fontSize: 11 }}
          />
          <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v}%`} />} />
          <Bar dataKey="usage" name="Usage" fill="var(--accent)" radius={[0, 4, 4, 0]} barSize={12} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
