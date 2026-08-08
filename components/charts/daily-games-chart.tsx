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

export function DailyGamesChart({
  data,
}: {
  data: Array<{ date: string; games: number; wins: number; losses: number }>;
}) {
  if (!data.length) {
    return <EmptyChart message="Not enough daily history yet." />;
  }

  const formatted = data.map((row) => ({
    ...row,
    label: row.date.slice(5),
  }));

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={formatted} barGap={2}>
          <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#5d6578", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "#5d6578", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={28}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
          <Bar dataKey="wins" name="Wins" stackId="a" fill="#6fbf9a" radius={[0, 0, 0, 0]} />
          <Bar dataKey="losses" name="Losses" stackId="a" fill="#d8796c" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
