"use client";

import { useEffect, useState } from "react";

import { formatMoney, formatNumber, type CurrencyCode } from "@/lib/format";
import type { LoanScenario, MonthlyPayment, YearlySummary } from "@/lib/loanMath";

type AmortizationTableProps = {
  standard: LoanScenario;
  accelerated: LoanScenario;
  hasPrepayment: boolean;
  currency: CurrencyCode;
  startMonth?: string;
  prepayments?: {
    extraMonthly?: number;
    extraYearly?: number;
    extraHalfYearly?: number;
    extraLumpSum?: number;
  };
};

type TableView = "standard" | "accelerated";
type ScheduleView = "yearly" | "monthly";

type ExtraColumnFlags = {
  showExtraMonthly: boolean;
  showExtraHalfYearly: boolean;
  showExtraYearly: boolean;
  showExtraLumpSum: boolean;
};

type YearlyExtraSummary = {
  year: number;
  extraMonthlyPaid: number;
  extraHalfYearlyPaid: number;
  extraYearlyPaid: number;
  extraLumpSumPaid: number;
};

type YearMonth = {
  year: number;
  month: number;
};

export default function AmortizationTable({
  standard,
  accelerated,
  hasPrepayment,
  currency,
  startMonth,
  prepayments,
}: AmortizationTableProps) {
  const [view, setView] = useState<TableView>(
    hasPrepayment ? "accelerated" : "standard"
  );
  const [scheduleView, setScheduleView] = useState<ScheduleView>("yearly");

  useEffect(() => {
    if (!hasPrepayment) {
      setView("standard");
    }
  }, [hasPrepayment]);

  const activeView = hasPrepayment ? view : "standard";
  const activeScenario = activeView === "accelerated" ? accelerated : standard;
  const yearlySchedule =
    activeView === "accelerated"
      ? accelerated.yearlySchedule
      : standard.yearlySchedule;
  const monthlySchedule =
    activeView === "accelerated"
      ? accelerated.monthlySchedule
      : standard.monthlySchedule;

  const hasExtraInputs = Boolean(
    prepayments &&
      ((prepayments.extraMonthly ?? 0) > 0 ||
        (prepayments.extraHalfYearly ?? 0) > 0 ||
        (prepayments.extraYearly ?? 0) > 0 ||
        (prepayments.extraLumpSum ?? 0) > 0)
  );

  const showExtras = Boolean(
    prepayments && hasPrepayment && hasExtraInputs && activeView === "accelerated"
  );
  const showExtraMonthly = showExtras && (prepayments?.extraMonthly ?? 0) > 0;
  const showExtraHalfYearly =
    showExtras && (prepayments?.extraHalfYearly ?? 0) > 0;
  const showExtraYearly = showExtras && (prepayments?.extraYearly ?? 0) > 0;
  const showExtraLumpSum = showExtras && (prepayments?.extraLumpSum ?? 0) > 0;
  const extraFlags: ExtraColumnFlags = {
    showExtraMonthly,
    showExtraHalfYearly,
    showExtraYearly,
    showExtraLumpSum,
  };
  const yearlyExtras = showExtras ? buildYearlyExtraSummary(monthlySchedule) : [];

  const handleDownloadCsv = () => {
    const headers = buildCsvHeaders(scheduleView, extraFlags);
    const rows =
      scheduleView === "yearly"
        ? yearlySchedule.map((entry) =>
            buildYearlyRow(
              entry,
              activeScenario.emi,
              yearlyExtras[entry.year - 1],
              extraFlags
            )
          )
        : monthlySchedule.map((entry, index) =>
            buildMonthlyRow(
              entry,
              formatMonthLabel(startMonth, index),
              extraFlags
            )
          );

    const csv = [headers, ...rows]
      .map((row) => row.map(toCsvValue).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `amortization-${activeView}-${scheduleView}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <details className="group rounded-3xl border border-slate-200/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-4 text-sm font-semibold text-slate-900">
        <span>
          Amortization Schedule ({scheduleView === "yearly" ? "Yearly" : "Monthly"})
        </span>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
          {activeView === "accelerated" ? "With Prepayments" : "Standard"}
        </span>
      </summary>

      <div className="mt-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {hasPrepayment ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setView("standard")}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  activeView === "standard"
                    ? "bg-indigo-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => setView("accelerated")}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  activeView === "accelerated"
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                With Prepayments
              </button>
            </div>
          ) : (
            <span className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600">
              Standard
            </span>
          )}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="rounded-full border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600"
            >
              Download CSV
            </button>
            <div className="flex items-center rounded-full border border-slate-200 bg-white p-1 text-xs font-semibold text-slate-600">
              <button
                type="button"
                onClick={() => setScheduleView("yearly")}
                className={`rounded-full px-3 py-1 transition ${
                  scheduleView === "yearly"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-500"
                }`}
              >
                Yearly
              </button>
              <button
                type="button"
                onClick={() => setScheduleView("monthly")}
                className={`rounded-full px-3 py-1 transition ${
                  scheduleView === "monthly"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-500"
                }`}
              >
                Monthly
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm text-slate-600">
            <thead className="text-xs uppercase text-slate-400">
              <tr>
                <th className="py-2 pr-4">
                  {scheduleView === "yearly" ? "Year" : "Month"}
                </th>
                <th className="py-2 pr-4">Monthly EMI</th>
                {showExtraMonthly ? (
                  <th className="py-2 pr-4">Extra Monthly</th>
                ) : null}
                {showExtraHalfYearly ? (
                  <th className="py-2 pr-4">Extra Half-Yearly</th>
                ) : null}
                {showExtraYearly ? (
                  <th className="py-2 pr-4">Extra Yearly</th>
                ) : null}
                {showExtraLumpSum ? (
                  <th className="py-2 pr-4">Lump Sum</th>
                ) : null}
                <th className="py-2 pr-4">Principal Paid</th>
                <th className="py-2 pr-4">Interest Paid</th>
                <th className="py-2 pr-4">Total Paid</th>
                <th className="py-2 pr-4">Balance</th>
              </tr>
            </thead>
            <tbody>
              {scheduleView === "yearly"
                ? yearlySchedule.map((entry) => (
                    <YearRow
                      key={`year-${entry.year}`}
                      entry={entry}
                      currency={currency}
                      emi={activeScenario.emi}
                      extraFlags={extraFlags}
                      extras={yearlyExtras[entry.year - 1]}
                    />
                  ))
                : monthlySchedule.map((entry, index) => (
                    <MonthRow
                      key={`month-${entry.month}`}
                      entry={entry}
                      currency={currency}
                      label={formatMonthLabel(startMonth, index)}
                      extraFlags={extraFlags}
                    />
                  ))}
            </tbody>
          </table>
        </div>
      </div>
    </details>
  );
}

type YearRowProps = {
  entry: YearlySummary;
  currency: CurrencyCode;
  emi: number;
  extras?: YearlyExtraSummary;
  extraFlags: ExtraColumnFlags;
};

function YearRow({ entry, currency, emi, extras, extraFlags }: YearRowProps) {
  return (
    <tr className="border-t border-slate-100">
      <td className="py-3 pr-4 font-semibold text-slate-800">
        Year {formatNumber(entry.year)}
      </td>
      <td className="py-3 pr-4 text-slate-700">
        {formatMoney(emi, currency)}
      </td>
      {extraFlags.showExtraMonthly ? (
        <td className="py-3 pr-4 text-slate-700">
          {formatMoney(extras?.extraMonthlyPaid ?? 0, currency)}
        </td>
      ) : null}
      {extraFlags.showExtraHalfYearly ? (
        <td className="py-3 pr-4 text-slate-700">
          {formatMoney(extras?.extraHalfYearlyPaid ?? 0, currency)}
        </td>
      ) : null}
      {extraFlags.showExtraYearly ? (
        <td className="py-3 pr-4 text-slate-700">
          {formatMoney(extras?.extraYearlyPaid ?? 0, currency)}
        </td>
      ) : null}
      {extraFlags.showExtraLumpSum ? (
        <td className="py-3 pr-4 text-slate-700">
          {formatMoney(extras?.extraLumpSumPaid ?? 0, currency)}
        </td>
      ) : null}
      <td className="py-3 pr-4 text-slate-700">
        {formatMoney(entry.principalPaid, currency)}
      </td>
      <td className="py-3 pr-4 text-slate-700">
        {formatMoney(entry.interestPaid, currency)}
      </td>
      <td className="py-3 pr-4 text-slate-700">
        {formatMoney(entry.totalPaid, currency)}
      </td>
      <td className="py-3 pr-4 font-semibold text-slate-800">
        {formatMoney(entry.remainingBalance, currency)}
      </td>
    </tr>
  );
}

type MonthRowProps = {
  entry: MonthlyPayment;
  currency: CurrencyCode;
  label: string;
  extraFlags: ExtraColumnFlags;
};

function MonthRow({ entry, currency, label, extraFlags }: MonthRowProps) {
  const principalPaid = entry.principalPaid + entry.extraPaid;
  const emiPaid = entry.principalPaid + entry.interestPaid;

  return (
    <tr className="border-t border-slate-100">
      <td className="py-3 pr-4 font-semibold text-slate-800">{label}</td>
      <td className="py-3 pr-4 text-slate-700">
        {formatMoney(emiPaid, currency)}
      </td>
      {extraFlags.showExtraMonthly ? (
        <td className="py-3 pr-4 text-slate-700">
          {formatMoney(entry.extraMonthlyPaid, currency)}
        </td>
      ) : null}
      {extraFlags.showExtraHalfYearly ? (
        <td className="py-3 pr-4 text-slate-700">
          {formatMoney(entry.extraHalfYearlyPaid, currency)}
        </td>
      ) : null}
      {extraFlags.showExtraYearly ? (
        <td className="py-3 pr-4 text-slate-700">
          {formatMoney(entry.extraYearlyPaid, currency)}
        </td>
      ) : null}
      {extraFlags.showExtraLumpSum ? (
        <td className="py-3 pr-4 text-slate-700">
          {formatMoney(entry.extraLumpSumPaid, currency)}
        </td>
      ) : null}
      <td className="py-3 pr-4 text-slate-700">
        {formatMoney(principalPaid, currency)}
      </td>
      <td className="py-3 pr-4 text-slate-700">
        {formatMoney(entry.interestPaid, currency)}
      </td>
      <td className="py-3 pr-4 text-slate-700">
        {formatMoney(entry.totalPaid, currency)}
      </td>
      <td className="py-3 pr-4 font-semibold text-slate-800">
        {formatMoney(entry.remainingBalance, currency)}
      </td>
    </tr>
  );
}

const monthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function parseYearMonth(value?: string): YearMonth | null {
  if (!value) {
    return null;
  }

  const [yearText, monthText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);

  if (!Number.isFinite(year) || !Number.isFinite(month)) {
    return null;
  }

  if (month < 1 || month > 12) {
    return null;
  }

  return { year, month };
}

function formatMonthLabel(startMonth: string | undefined, index: number): string {
  const parsed = parseYearMonth(startMonth);
  if (!parsed) {
    return `Month ${index + 1}`;
  }

  const totalMonths = parsed.year * 12 + (parsed.month - 1) + index;
  const year = Math.floor(totalMonths / 12);
  const month = (totalMonths % 12) + 1;
  const monthName = monthNames[month - 1] ?? "";

  return `Month ${index + 1}: ${monthName} ${year}`;
}

function buildYearlyExtraSummary(
  monthlySchedule: MonthlyPayment[]
): YearlyExtraSummary[] {
  const summary: YearlyExtraSummary[] = [];

  monthlySchedule.forEach((entry) => {
    const yearIndex = Math.ceil(entry.month / 12) - 1;
    if (!summary[yearIndex]) {
      summary[yearIndex] = {
        year: yearIndex + 1,
        extraMonthlyPaid: 0,
        extraHalfYearlyPaid: 0,
        extraYearlyPaid: 0,
        extraLumpSumPaid: 0,
      };
    }

    summary[yearIndex].extraMonthlyPaid += entry.extraMonthlyPaid;
    summary[yearIndex].extraHalfYearlyPaid += entry.extraHalfYearlyPaid;
    summary[yearIndex].extraYearlyPaid += entry.extraYearlyPaid;
    summary[yearIndex].extraLumpSumPaid += entry.extraLumpSumPaid;
  });

  return summary;
}

function buildCsvHeaders(
  scheduleView: ScheduleView,
  extraFlags: ExtraColumnFlags
): string[] {
  const headers = [scheduleView === "yearly" ? "Year" : "Month", "Monthly EMI"];

  if (extraFlags.showExtraMonthly) {
    headers.push("Extra Monthly");
  }

  if (extraFlags.showExtraHalfYearly) {
    headers.push("Extra Half-Yearly");
  }

  if (extraFlags.showExtraYearly) {
    headers.push("Extra Yearly");
  }

  if (extraFlags.showExtraLumpSum) {
    headers.push("Lump Sum");
  }

  headers.push(
    "Principal Paid",
    "Interest Paid",
    "Total Paid",
    "Balance"
  );

  return headers;
}

function buildYearlyRow(
  entry: YearlySummary,
  emi: number,
  extras: YearlyExtraSummary | undefined,
  extraFlags: ExtraColumnFlags
): Array<number | string> {
  const row: Array<number | string> = [`Year ${entry.year}`, emi];

  if (extraFlags.showExtraMonthly) {
    row.push(extras?.extraMonthlyPaid ?? 0);
  }

  if (extraFlags.showExtraHalfYearly) {
    row.push(extras?.extraHalfYearlyPaid ?? 0);
  }

  if (extraFlags.showExtraYearly) {
    row.push(extras?.extraYearlyPaid ?? 0);
  }

  if (extraFlags.showExtraLumpSum) {
    row.push(extras?.extraLumpSumPaid ?? 0);
  }

  row.push(
    entry.principalPaid,
    entry.interestPaid,
    entry.totalPaid,
    entry.remainingBalance
  );

  return row;
}

function buildMonthlyRow(
  entry: MonthlyPayment,
  label: string,
  extraFlags: ExtraColumnFlags
): Array<number | string> {
  const emiPaid = entry.principalPaid + entry.interestPaid;
  const row: Array<number | string> = [label, emiPaid];

  if (extraFlags.showExtraMonthly) {
    row.push(entry.extraMonthlyPaid);
  }

  if (extraFlags.showExtraHalfYearly) {
    row.push(entry.extraHalfYearlyPaid);
  }

  if (extraFlags.showExtraYearly) {
    row.push(entry.extraYearlyPaid);
  }

  if (extraFlags.showExtraLumpSum) {
    row.push(entry.extraLumpSumPaid);
  }

  row.push(
    entry.principalPaid + entry.extraPaid,
    entry.interestPaid,
    entry.totalPaid,
    entry.remainingBalance
  );

  return row;
}

function toCsvValue(value: number | string): string {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value.toFixed(2) : "0";
  }

  if (value.includes("\"")) {
    return `"${value.replace(/"/g, "\"\"")}"`;
  }

  if (value.includes(",") || value.includes("\n")) {
    return `"${value}"`;
  }

  return value;
}
