"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import { ChartContainer, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslations } from "@/providers/i18n-provider";
import type { AdminDashboardAnalytics } from "@/types/analytics.types";
import { formatDate } from "@/utils/date";

const COLORS = {
  primary: "var(--chart-1)",
  primarySoft: "var(--chart-2)",
  primaryLight: "var(--chart-3)",
  success: "var(--chart-4)",
  warning: "var(--chart-5)",
  danger: "var(--chart-6)",
  muted: "#e5e7eb"
};

export function DashboardCharts({ data }: { data: AdminDashboardAnalytics }) {
  const t = useTranslations("dashboard.charts");
  const completionConfig: ChartConfig = {
    start_rate: { label: t("start"), color: COLORS.primary },
    middle_rate: { label: t("middle"), color: COLORS.primarySoft },
    end_rate: { label: t("end"), color: COLORS.primaryLight }
  };
  const validationConfig: ChartConfig = {
    valid: { label: t("valid"), color: COLORS.success },
    suspicious: { label: t("suspicious"), color: COLORS.warning },
    rejected: { label: t("rejected"), color: COLORS.danger }
  };
  const checkpointConfig: ChartConfig = {
    completed: { label: t("completed"), color: COLORS.primary },
    missing: { label: t("missing"), color: COLORS.muted }
  };
  const reviewConfig: ChartConfig = {
    Pending: { label: t("pending"), color: COLORS.warning },
    Approved: { label: t("approved"), color: COLORS.success },
    Rejected: { label: t("reviewRejected"), color: COLORS.danger }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <ChartCard
        title={t("matchCompletionTitle")}
        empty={data.match_completion.length === 0}
        className="xl:col-span-2"
      >
        <ChartContainer config={completionConfig} className="h-[310px]">
          <BarChart accessibilityLayer data={data.match_completion} margin={{ left: 0, right: 8 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="opponent"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              interval={0}
              angle={-25}
              textAnchor="end"
              height={80}
              tickFormatter={(value: string) =>
                value.length > 14 ? `${value.slice(0, 14)}...` : value
              }
            />
            <YAxis
              domain={[0, 100]}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value: number) => `${value}%`}
              width={42}
            />
            <Tooltip
              cursor={{ fill: "#f3f4f6" }}
              content={
                <ChartTooltipContent
                  config={completionConfig}
                  valueFormatter={(value) => `${Number(value).toFixed(1)}%`}
                />
              }
            />
            <Legend formatter={(value: string) => completionConfig[value]?.label ?? value} />
            <Bar dataKey="start_rate" fill="var(--color-start_rate)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="middle_rate" fill="var(--color-middle_rate)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="end_rate" fill="var(--color-end_rate)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </ChartCard>

      <ChartCard
        title={t("checkpointTitle")}
        empty={data.checkpoint_completion.every((item) => item.expected === 0)}
      >
        <ChartContainer config={checkpointConfig} className="h-[310px]">
          <BarChart
            accessibilityLayer
            data={data.checkpoint_completion.map((item) => ({
              ...item,
              checkpointLabel: t(item.checkpoint.toLowerCase())
            }))}
            layout="vertical"
            margin={{ left: 8, right: 8 }}
          >
            <CartesianGrid horizontal={false} strokeDasharray="3 3" />
            <XAxis type="number" hide />
            <YAxis
              dataKey="checkpointLabel"
              type="category"
              tickLine={false}
              axisLine={false}
              width={72}
            />
            <Tooltip
              cursor={{ fill: "#f9fafb" }}
              content={<ChartTooltipContent config={checkpointConfig} />}
            />
            <Legend formatter={(value: string) => checkpointConfig[value]?.label ?? value} />
            <Bar dataKey="completed" stackId="checkpoint" fill="var(--color-completed)" />
            <Bar
              dataKey="missing"
              stackId="checkpoint"
              fill="var(--color-missing)"
              radius={[0, 4, 4, 0]}
            />
          </BarChart>
        </ChartContainer>
      </ChartCard>

      <ChartCard
        title={t("validationTrendTitle")}
        empty={data.validation_trend.length === 0}
        className="xl:col-span-2"
      >
        <ChartContainer config={validationConfig} className="h-[290px]">
          <BarChart accessibilityLayer data={data.validation_trend}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              tickFormatter={(value: string) => formatDate(value).slice(0, 5)}
            />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
            <Tooltip
              cursor={{ fill: "#f3f4f6" }}
              content={
                <ChartTooltipContent
                  config={validationConfig}
                  labelFormatter={(value: React.ReactNode) => formatDate(String(value))}
                />
              }
            />
            <Legend formatter={(value: string) => validationConfig[value]?.label ?? value} />
            <Bar dataKey="valid" stackId="validation" fill="var(--color-valid)" />
            <Bar dataKey="suspicious" stackId="validation" fill="var(--color-suspicious)" />
            <Bar
              dataKey="rejected"
              stackId="validation"
              fill="var(--color-rejected)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </ChartCard>

      <ChartCard
        title={t("reviewTitle")}
        empty={data.review_breakdown.every((item) => item.count === 0)}
      >
        <ChartContainer config={reviewConfig} className="h-[290px]">
          <PieChart accessibilityLayer>
            <Tooltip
              content={
                <ChartTooltipContent
                  config={reviewConfig}
                  valueFormatter={(value) => String(value)}
                />
              }
            />
            <Pie
              data={data.review_breakdown}
              dataKey="count"
              nameKey="status"
              innerRadius={58}
              outerRadius={92}
              paddingAngle={2}
            >
              {data.review_breakdown.map((item) => (
                <Cell
                  key={item.status}
                  fill={reviewConfig[item.status].color}
                  stroke="transparent"
                />
              ))}
            </Pie>
            <Legend formatter={(value: string) => reviewConfig[value]?.label ?? value} />
          </PieChart>
        </ChartContainer>
      </ChartCard>
    </div>
  );
}

function ChartCard({
  title,
  empty,
  className,
  children
}: {
  title: string;
  empty: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("dashboard.charts");

  return (
    <Card className={className}>
      <CardHeader className="h-10">
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {empty ? (
          <div className="flex h-[270px] items-center justify-center text-sm text-neutral-500">
            {t("noData")}
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
