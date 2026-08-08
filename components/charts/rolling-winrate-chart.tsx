"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import { EmptyChart } from "@/components/charts/empty-chart";
import { formatDateTime } from "@/lib/utils";

type Point = {
  battleTime: string;
  winRate: number | null;
  windowSize: number;
};

export function RollingWinRateChart({ data }: { data: Point[] }) {
  const series = data
    .filter((d) => d.winRate != null)
    .map((d) => ({
      label: formatDateTime(d.battleTime),
      winRate: Number(((d.winRate ?? 0) * 100).toFixed(1)),
      windowSize: d.windowSize,
    }));

  if (series.length < 2) return <EmptyChart label="Need more battles for a trend" />;

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="wrFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            minTickGap={28}
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
          />
          <YAxis
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            width={36}
            tickFormatter={(v) => `${v}%`}
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
          />
          <Tooltip
            content={
              <ChartTooltip valueFormatter={(v) => `${v}%`} />
            }
          />
          <Area
            type="monotone"
            dataKey="winRate"
            name="Win rate"
            stroke="var(--accent)"
            strokeWidth={2}
            fill="url(#wrFill)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0, fill: "var(--accent)" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
