"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatMoney, formatNumber, type CurrencyCode } from "@/lib/format";
import type { LoanScenario } from "@/lib/loanMath";

const pieColors = ["#2563eb", "#f97316"];
const initialChartSize = { width: 1, height: 1 };

type ChartsPanelProps = {
  standard: LoanScenario;
  accelerated: LoanScenario;
  hasPrepayment: boolean;
  currency: CurrencyCode;
};

export default function ChartsPanel({
  standard,
  accelerated,
  hasPrepayment,
  currency,
}: ChartsPanelProps) {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setIsReady(true);
  }, []);

  const standardBreakdown = buildBreakdown(standard);
  const acceleratedBreakdown = buildBreakdown(accelerated);

  const interestComparison = [
    { name: "Standard", value: standard.totalInterest },
    { name: "With Prepayments", value: accelerated.totalInterest },
  ];

  const tenureComparison = [
    { name: "Standard", value: standard.tenureMonths },
    { name: "With Prepayments", value: accelerated.tenureMonths },
  ];

  const maxYears = Math.max(
    standard.yearlySchedule.length,
    accelerated.yearlySchedule.length
  );

  const balanceSeries = Array.from({ length: maxYears }, (_, index) => {
    const standardYear = standard.yearlySchedule[index];
    const acceleratedYear = accelerated.yearlySchedule[index];
    return {
      year: index + 1,
      standard: standardYear?.remainingBalance ?? 0,
      accelerated: acceleratedYear?.remainingBalance ?? 0,
    };
  });

  return (
    <div className="grid gap-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
        <div className="mb-4">
          <p className="text-sm font-semibold text-slate-800">
            Principal vs Interest
          </p>
          <p className="text-xs text-slate-500">
            Percentage split with totals for each plan.
          </p>
        </div>
        <div className={`grid gap-6 ${hasPrepayment ? "lg:grid-cols-2" : ""}`}>
          {isReady ? (
            <BreakdownBlock
              title="Standard"
              items={standardBreakdown}
              currency={currency}
            />
          ) : (
            <ChartPlaceholder />
          )}
          {hasPrepayment ? (
            isReady ? (
              <BreakdownBlock
                title="With Prepayments"
                items={acceleratedBreakdown}
                currency={currency}
              />
            ) : (
              <ChartPlaceholder />
            )
          ) : null}
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
        <div className="mb-4">
          <p className="text-sm font-semibold text-slate-800">
            Standard vs Prepayment
          </p>
          <p className="text-xs text-slate-500">
            Interest and tenure impact at a glance.
          </p>
        </div>
        <div className="grid gap-4">
          <div className="h-40">
            {isReady ? (
              <ResponsiveContainer
                width="100%"
                height="100%"
                minHeight={1}
                minWidth={1}
                initialDimension={initialChartSize}
              >
                <BarChart data={interestComparison} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={{ fill: "#475569", fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value) => formatMoney(Number(value), currency)}
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: "#e2e8f0",
                    }}
                  />
                  <Bar dataKey="value" fill="#2563eb" radius={[8, 8, 8, 8]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartPlaceholder />
            )}
          </div>
          <div className="h-40">
            {isReady ? (
              <ResponsiveContainer
                width="100%"
                height="100%"
                minHeight={1}
                minWidth={1}
                initialDimension={initialChartSize}
              >
                <BarChart data={tenureComparison} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={{ fill: "#475569", fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value) => `${formatNumber(Number(value), 0)} mos`}
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: "#e2e8f0",
                    }}
                  />
                  <Bar dataKey="value" fill="#0f766e" radius={[8, 8, 8, 8]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartPlaceholder />
            )}
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
        <div className="mb-4">
          <p className="text-sm font-semibold text-slate-800">
            Balance Amortization
          </p>
          <p className="text-xs text-slate-500">
            Balance drop over time with and without prepayments.
          </p>
        </div>
        <div className="h-72">
          {isReady ? (
            <ResponsiveContainer
              width="100%"
              height="100%"
              minHeight={1}
              minWidth={1}
              initialDimension={initialChartSize}
            >
              <LineChart data={balanceSeries} margin={{ left: 12, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="year"
                  tick={{ fill: "#475569", fontSize: 12 }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#475569", fontSize: 12 }}
                  tickLine={false}
                  tickFormatter={(value) => formatMoney(Number(value), currency)}
                  width={80}
                />
                <Tooltip
                  formatter={(value) => formatMoney(Number(value), currency)}
                  labelFormatter={(label) => `Year ${label}`}
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: "#e2e8f0",
                  }}
                />
                <Legend verticalAlign="top" height={24} />
                <Line
                  type="monotone"
                  dataKey="standard"
                  name="Standard"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="accelerated"
                  name="With Prepayments"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <ChartPlaceholder />
          )}
        </div>
      </div>
    </div>
  );
}

function ChartPlaceholder() {
  return (
    <div className="h-full w-full animate-pulse rounded-2xl bg-slate-100" />
  );
}

type BreakdownItem = {
  name: string;
  value: number;
  percent: number;
  color: string;
};

function buildBreakdown(scenario: LoanScenario): BreakdownItem[] {
  const total = scenario.totalPrincipal + scenario.totalInterest;
  const principalPercent = total > 0 ? (scenario.totalPrincipal / total) * 100 : 0;
  const interestPercent = total > 0 ? (scenario.totalInterest / total) * 100 : 0;

  return [
    {
      name: "Principal",
      value: scenario.totalPrincipal,
      percent: principalPercent,
      color: pieColors[0],
    },
    {
      name: "Interest",
      value: scenario.totalInterest,
      percent: interestPercent,
      color: pieColors[1],
    },
  ];
}

type BreakdownBlockProps = {
  title: string;
  items: BreakdownItem[];
  currency: CurrencyCode;
};

function BreakdownBlock({ title, items, currency }: BreakdownBlockProps) {
  return (
    <div className="min-w-0 space-y-3 rounded-2xl border border-slate-100 bg-white/70 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </p>
      <div className="grid gap-4 sm:grid-cols-[1fr_150px] sm:items-center xl:grid-cols-[1fr_170px]">
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.name} className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-800">
                  {formatNumber(item.percent, 1)}%
                </p>
                <p className="text-[11px] text-slate-500">
                  {formatMoney(item.value, currency)}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="h-44 pb-6">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minHeight={1}
            minWidth={1}
            initialDimension={initialChartSize}
          >
            <PieChart>
              <Pie
                data={items}
                dataKey="value"
                nameKey="name"
                innerRadius={44}
                outerRadius={64}
                paddingAngle={3}
                labelLine={false}
              >
                {items.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ display: "none" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
