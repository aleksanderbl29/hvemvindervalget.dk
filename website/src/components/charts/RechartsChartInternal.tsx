"use client";

import { PARTY_BY_CODE } from "@/data/parties";
import { chartTheme } from "@/lib/charts/theme";

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import type { RechartsChartData } from "@/lib/api/types";

type ChartData = {
  date?: string;
  x?: string | number;
  [key: string]: string | number | undefined;
};

/**
 * Transforms chart data into Recharts format.
 */
function transformChartData(chartData: RechartsChartData): ChartData[] {
  if (chartData.series.length === 0) return [];

  const xValues = new Set<string | number>();
  chartData.series.forEach((series) => {
    series.data.forEach((point) => {
      const x = point.date ?? point.x;
      if (x !== undefined) xValues.add(x);
    });
  });

  const data: ChartData[] = Array.from(xValues)
    .sort((a, b) => {
      if (typeof a === "string" && typeof b === "string") {
        return a.localeCompare(b);
      }
      return a < b ? -1 : a > b ? 1 : 0;
    })
    .map((x) => {
      const point: ChartData = {
        date: typeof x === "string" ? x : undefined,
        x: x,
      };

      chartData.series.forEach((series) => {
        const seriesPoint = series.data.find(
          (p) => (p.date ?? p.x) === x
        );
        if (seriesPoint) {
          point[series.name] = seriesPoint.value;
        }
      });

      return point;
    });

  return data;
}

export type RechartsChartInternalProps = {
  chartData: RechartsChartData;
  ariaLabel?: string;
  height?: number | string;
};

export function RechartsChartInternal({
  chartData,
  ariaLabel,
  height = "40vh",
}: RechartsChartInternalProps) {
  const transformedData = transformChartData(chartData);
  const ChartComponent =
    chartData.type === "line"
      ? LineChart
      : chartData.type === "area"
        ? AreaChart
        : BarChart;

  const heightStyle =
    typeof height === "string" ? height : `${height}px`;

  const minHeight = typeof height === "number"
    ? `${height}px`
    : height.includes("vh")
      ? "300px"
      : height;

  return (
    <div
      className="w-full"
      style={{ height: heightStyle, minHeight }}
      aria-label={ariaLabel}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ChartComponent
          data={transformedData}
          margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
        >
          <CartesianGrid vertical={false} stroke={chartTheme.grid} strokeWidth={0.5} />
          <XAxis
            dataKey={chartData.series[0]?.data[0]?.date ? "date" : "x"}
            stroke={chartTheme.axis}
            strokeWidth={0.5}
            style={{ fontFamily: chartTheme.fontFamily, fontSize: "11px" }}
            tick={{ fill: chartTheme.muted }}
            label={
              chartData.xAxisLabel
                ? {
                    value: chartData.xAxisLabel,
                    position: "insideBottom",
                    offset: -5,
                    style: { fontFamily: chartTheme.fontFamily, fontSize: "11px" },
                  }
                : undefined
            }
          />
          <YAxis
            stroke={chartTheme.axis}
            strokeWidth={0.5}
            style={{ fontFamily: chartTheme.fontFamily, fontSize: "11px" }}
            tick={{ fill: chartTheme.muted }}
            {...(chartData.type === "bar" || chartData.type === "area"
              ? {
                  domain: [0, 100],
                  ticks: [0, 25, 50, 75, 100],
                  tickFormatter: (value: number) => `${Math.round(value)}%`,
                }
              : {})}
            label={
              chartData.yAxisLabel
                ? {
                    value: chartData.yAxisLabel,
                    angle: -90,
                    position: "insideLeft",
                    style: { fontFamily: chartTheme.fontFamily, fontSize: "11px" },
                  }
                : undefined
            }
          />
          {chartData.series.map((series, index) => {
            const color = series.color ?? PARTY_BY_CODE[series.name]?.color ?? chartTheme.seriesColors[index % chartTheme.seriesColors.length];

            if (chartData.type === "bar") {
              return (
                <Bar
                  key={series.name}
                  dataKey={series.name}
                  stackId="1"
                  fill={color}
                  stroke={color}
                  strokeWidth={0.5}
                  isAnimationActive={true}
                  animationDuration={800}
                  animationEasing="ease-out"
                />
              );
            }

            if (chartData.type === "area") {
              return (
                <Area
                  key={series.name}
                  type="monotone"
                  dataKey={series.name}
                  stackId="1"
                  stroke={color}
                  fill={color}
                  strokeWidth={0.5}
                  isAnimationActive={true}
                  animationDuration={800}
                  animationEasing="ease-out"
                />
              );
            }

            return (
              <Line
                key={series.name}
                type="monotone"
                dataKey={series.name}
                stroke={color}
                fill={color}
                strokeWidth={1.5}
                dot={false}
                activeDot={false}
                isAnimationActive={true}
                animationDuration={800}
                animationEasing="ease-out"
              />
            );
          })}
        </ChartComponent>
      </ResponsiveContainer>
    </div>
  );
}
