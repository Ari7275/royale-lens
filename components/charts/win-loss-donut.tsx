"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartTooltip } from "./chart-tooltip";
import { EmptyChart } from "./empty-chart";

export function WinLossDonut({
  wins,
  losses,
  draws = 0,
}: {
  wins: number;
  losses: number;
  draws?: number;
}) {
  const data = [
    { name: "Wins", value: wins, color: "#6fbf9a" },
    { name: "Losses", value: losses, color: "#d8796c" },
    { name: "Draws", value: draws, color: "#5d6578" },
  ].filter((d) => d.value > 0);

  if (!data.length) {
    return <EmptyChart message="No decided battles recorded yet." />;
  }

  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={58}
            outerRadius={82}
            paddingAngle={3}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
