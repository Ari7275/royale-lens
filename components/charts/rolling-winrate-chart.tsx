"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip } from "./chart-tooltip";
import { EmptyChart } from "./empty-chart";

export function RollingWinRateChart({
  data,
}: {
  data: Array<{ battleTime: string; winRate: number | null }>;
}) {
  const points = data
    .filter((d) => d.winRate != null)
    .map((d) => ({
      label: d.battleTime.slice(5, 16).replace("T", " "),
      winRate: Number(((d.winRate ?? 0) * 100).toFixed(1)),
    }));

  if (points.length < 2) {
    return <EmptyChart message="Need more battles to chart rolling win rate." />;
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points}>
          <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#5d6578", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            minTickGap={28}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: "#5d6578", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={32}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip content={<ChartTooltip />} />
          <Line
            type="monotone"
            dataKey="winRate"
            name="Win rate"
            stroke="#d4a574"
            strokeWidth={2.2}
            dot={false}
            activeDot={{ r: 4, fill: "#d4a574" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
