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

type Point = {
  date: string;
  wins: number;
  losses: number;
  draws: number;
};

export function DailyGamesChart({ data }: { data: Point[] }) {
  if (!data.length) return <EmptyChart />;

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            minTickGap={24}
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            width={28}
            tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
          />
          <Tooltip content={<ChartTooltip />} />
          <Bar dataKey="wins" name="Wins" stackId="a" fill="var(--win)" radius={[0, 0, 0, 0]} />
          <Bar dataKey="losses" name="Losses" stackId="a" fill="var(--loss)" />
          <Bar dataKey="draws" name="Draws" stackId="a" fill="var(--draw)" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
