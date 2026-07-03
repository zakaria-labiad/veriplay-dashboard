"use client";

import * as React from "react";
import { ResponsiveContainer, type TooltipContentProps, type TooltipValueType } from "recharts";

import { cn } from "@/utils/cn";

export type ChartConfig = Record<
  string,
  {
    label: string;
    color: string;
  }
>;

export function ChartContainer({
  config,
  className,
  children
}: {
  config: ChartConfig;
  className?: string;
  children: React.ComponentProps<typeof ResponsiveContainer>["children"];
}) {
  const style = Object.fromEntries(
    Object.entries(config).map(([key, item]) => [`--color-${key}`, item.color])
  ) as React.CSSProperties;

  return (
    <div
      className={cn("flex aspect-video min-h-[240px] w-full justify-center text-xs", className)}
      style={style}
    >
      <ResponsiveContainer>{children}</ResponsiveContainer>
    </div>
  );
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  config,
  labelFormatter,
  valueFormatter
}: Partial<TooltipContentProps<TooltipValueType, string>> & {
  config: ChartConfig;
  labelFormatter?: (label: React.ReactNode) => React.ReactNode;
  valueFormatter?: (value: TooltipValueType, name: string) => React.ReactNode;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <div className="min-w-36 rounded-lg border border-neutral-200 bg-white-50 p-3 shadow-lg">
      {label !== undefined ? (
        <div className="mb-2 font-semibold text-neutral-900">
          {labelFormatter ? labelFormatter(label) : String(label)}
        </div>
      ) : null}
      <div className="grid gap-1.5">
        {payload.map((item) => {
          const name = String(item.name ?? item.dataKey ?? "");
          const itemConfig = config[name] ?? config[String(item.dataKey)];
          const value = item.value ?? 0;
          return (
            <div
              key={`${String(item.dataKey)}-${name}`}
              className="flex items-center justify-between gap-4 text-neutral-600"
            >
              <span className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: item.color ?? itemConfig?.color }}
                />
                {itemConfig?.label ?? name}
              </span>
              <span className="font-mono font-medium text-neutral-900">
                {valueFormatter ? valueFormatter(value, name) : String(value)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
