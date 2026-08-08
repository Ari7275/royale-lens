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
import { ChartTooltip } from "./chart-tooltip";
import { EmptyChart } from "./empty-chart";

export function UsageBars({
  data,
  valueKey = "usageRate",
  nameKey = "name",
}: {
  data: Array<Record<string, string | number>>;
  valueKey?: string;
  nameKey?: string;
}) {
  if (!data.length) {
    return <EmptyChart message="No usage data available." />;
  }

  const formatted = data.map((row) => ({
    ...row,
    display:
      typeof row[valueKey] === "number" && (row[valueKey] as number) <= 1
        ? Number(((row[valueKey] as number) * 100).toFixed(1))
        : row[valueKey],
  }));

  return (
    <div className="h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={formatted} layout="vertical" margin={{ left: 8, right: 12 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.04)" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fill: "#5d6578", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <YAxis
            type="category"
            dataKey={nameKey}
            width={110}
            tick={{ fill: "#8b93a7", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
          <Bar dataKey="display" name="Usage" fill="#8fa4ff" radius={[0, 6, 6, 0]} barSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
