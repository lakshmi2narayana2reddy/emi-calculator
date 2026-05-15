"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  Calculator,
  Coins,
  Landmark,
  LineChart,
  PiggyBank,
  Timer,
  TrendingDown,
} from "lucide-react";

import AmortizationTable from "@/components/AmortizationTable";
import ChartsPanel from "@/components/ChartsPanel";
import InputSlider from "@/components/InputSlider";
import MetricCard from "@/components/MetricCard";
import {
  formatMoney,
  formatNumber,
  formatTenure,
  type CurrencyCode,
} from "@/lib/format";
import {
  calculateLoanScenarios,
  emptyPrepayments,
  hasPrepayment,
  type PrepaymentInputs,
} from "@/lib/loanMath";

type TenureUnit = "years" | "months";
type DownPaymentMode = "percent" | "amount";
type PrepaymentAmountKey =
  | "extraMonthly"
  | "extraYearly"
  | "extraHalfYearly"
  | "extraLumpSum";

const initialHomePrice = 5500000;
const initialDownPaymentPercent = 20;
const initialStartMonth = "";

const currencyOptions: { code: CurrencyCode; label: string }[] = [
  { code: "INR", label: "INR - Indian Rupee" },
  { code: "USD", label: "USD - US Dollar" },
  { code: "EUR", label: "EUR - Euro" },
  { code: "GBP", label: "GBP - British Pound" },
  { code: "AED", label: "AED - UAE Dirham" },
];

const currencySymbols: Record<CurrencyCode, string> = {
  INR: "\u20B9",
  USD: "$",
  EUR: "EUR",
  GBP: "GBP",
  AED: "AED",
};

const getLumpSumIndex = (value?: string) => {
  if (!value?.startsWith("m:")) {
    return "";
  }

  return value.slice(2);
};

type YearMonth = {
  year: number;
  month: number;
};

const parseYearMonth = (value?: string): YearMonth | null => {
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
};

const resolveLumpSumMonthIndex = (
  lumpSumMonth: string | undefined,
  startMonth: string
): number | null => {
  if (!lumpSumMonth) {
    return null;
  }

  if (lumpSumMonth.startsWith("m:")) {
    const rawValue = Number(lumpSumMonth.slice(2));
    if (!Number.isFinite(rawValue) || rawValue <= 0) {
      return null;
    }

    return Math.floor(rawValue);
  }

  const target = parseYearMonth(lumpSumMonth);
  const start = parseYearMonth(startMonth);

  if (!target || !start) {
    return null;
  }

  const diff = (target.year - start.year) * 12 + (target.month - start.month);
  if (diff < 0) {
    return null;
  }

  return diff + 1;
};

const calculateInflatedExtrasTotal = (
  monthlyBase: number,
  months: number,
  annualRate: number
): number => {
  if (!Number.isFinite(monthlyBase) || monthlyBase <= 0) {
    return 0;
  }

  if (!Number.isFinite(months) || months <= 0) {
    return 0;
  }

  if (!Number.isFinite(annualRate) || annualRate <= 0) {
    return monthlyBase * months;
  }

  const safeMonths = Math.floor(months);
  const fullYears = Math.floor(safeMonths / 12);
  const remainingMonths = safeMonths % 12;
  let total = 0;

  for (let year = 0; year < fullYears; year += 1) {
    total += monthlyBase * 12 * Math.pow(1 + annualRate, year);
  }

  if (remainingMonths > 0) {
    total +=
      monthlyBase * remainingMonths * Math.pow(1 + annualRate, fullYears);
  }

  return total;
};

export default function Home() {
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [startMonth, setStartMonth] = useState(initialStartMonth);
  const [homePrice, setHomePrice] = useState(initialHomePrice);
  const [downPaymentMode, setDownPaymentMode] =
    useState<DownPaymentMode>("percent");
  const [downPaymentPercent, setDownPaymentPercent] = useState(
    initialDownPaymentPercent
  );
  const [downPaymentAmount, setDownPaymentAmount] = useState(
    Math.round((initialHomePrice * initialDownPaymentPercent) / 100)
  );
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>("years");
  const [tenureInput, setTenureInput] = useState(20);
  const [prepaymentEnabled, setPrepaymentEnabled] = useState(false);
  const [propertyTax, setPropertyTax] = useState(0);
  const [homeInsurance, setHomeInsurance] = useState(0);
  const [hoaFees, setHoaFees] = useState(0);
  const [annualInflationRate, setAnnualInflationRate] = useState(0);
  const [lumpSumWarning, setLumpSumWarning] = useState<string | null>(null);
  const [prepayments, setPrepayments] = useState<PrepaymentInputs>({
    extraMonthly: 0,
    extraYearly: 0,
    extraHalfYearly: 0,
    extraLumpSum: 0,
    lumpSumMonth: initialStartMonth,
  });

  const tenureMonths =
    tenureUnit === "years"
      ? Math.round(tenureInput * 12)
      : Math.round(tenureInput);

  const safeTenureMonths =
    Number.isFinite(tenureMonths) && tenureMonths > 0
      ? Math.round(tenureMonths)
      : 1;
  const lumpSumOptions = Array.from(
    { length: safeTenureMonths },
    (_, index) => index + 1
  );
  const lumpSumIndex = getLumpSumIndex(prepayments.lumpSumMonth);
  const lumpSumMonthIndex = resolveLumpSumMonthIndex(
    prepayments.lumpSumMonth,
    startMonth
  );

  const currencySymbol = currencySymbols[currency];
  const formatCurrency = (value: number, decimals = 0) =>
    formatMoney(value, currency, decimals);

  const loanAmount = Math.max(0, homePrice - downPaymentAmount);

  const effectivePrepayments = prepaymentEnabled
    ? prepayments
    : emptyPrepayments;

  const { standard, accelerated } = useMemo(
    () =>
      calculateLoanScenarios(
        {
          principal: loanAmount,
          annualRate: interestRate,
          tenureMonths,
          startMonth,
        },
        effectivePrepayments
      ),
    [loanAmount, interestRate, tenureMonths, startMonth, effectivePrepayments]
  );

  const { accelerated: validationScenario } = useMemo(() => {
    const validationPrepayments = prepaymentEnabled
      ? {
          ...prepayments,
          extraLumpSum: 0,
          lumpSumMonth: "",
        }
      : emptyPrepayments;

    return calculateLoanScenarios(
      {
        principal: loanAmount,
        annualRate: interestRate,
        tenureMonths,
        startMonth,
      },
      validationPrepayments
    );
  }, [
    loanAmount,
    interestRate,
    tenureMonths,
    startMonth,
    prepaymentEnabled,
    prepayments.extraMonthly,
    prepayments.extraHalfYearly,
    prepayments.extraYearly,
  ]);

  const lumpSumMax = useMemo(() => {
    if (!prepaymentEnabled) {
      return null;
    }

    if (!lumpSumMonthIndex) {
      return null;
    }

    const schedule = validationScenario.monthlySchedule;
    if (lumpSumMonthIndex < 1 || lumpSumMonthIndex > schedule.length) {
      return null;
    }

    return Math.max(0, schedule[lumpSumMonthIndex - 1].remainingBalance);
  }, [prepaymentEnabled, lumpSumMonthIndex, validationScenario]);

  const prepaymentActive =
    prepaymentEnabled && hasPrepayment(prepayments);
  const showPrepaymentComparison = prepaymentEnabled;
  const currentScenario = prepaymentActive ? accelerated : standard;
  const interestSaved = Math.max(
    0,
    standard.totalInterest - accelerated.totalInterest
  );
  const tenureReduced = Math.max(
    0,
    standard.tenureMonths - accelerated.tenureMonths
  );
  const monthlyExtras = Math.max(0, propertyTax + homeInsurance + hoaFees);
  const totalMonthlyOutflow = currentScenario.emi + monthlyExtras;
  const inflationRate = Math.max(0, annualInflationRate) / 100;
  const standardExtrasTotal = calculateInflatedExtrasTotal(
    monthlyExtras,
    standard.tenureMonths,
    inflationRate
  );
  const acceleratedExtrasTotal = calculateInflatedExtrasTotal(
    monthlyExtras,
    accelerated.tenureMonths,
    inflationRate
  );
  const standardAllInTotal = standard.totalPaid + standardExtrasTotal;
  const acceleratedAllInTotal = accelerated.totalPaid + acceleratedExtrasTotal;

  const handleStartMonthChange = (value: string) => {
    setStartMonth(value);
    setPrepayments((previous) => {
      if (!value) {
        return {
          ...previous,
          lumpSumMonth: previous.lumpSumMonth?.startsWith("m:")
            ? previous.lumpSumMonth
            : "",
        };
      }

      if (!previous.lumpSumMonth || previous.lumpSumMonth.startsWith("m:")) {
        return {
          ...previous,
          lumpSumMonth: value,
        };
      }

      if (previous.lumpSumMonth < value) {
        return {
          ...previous,
          lumpSumMonth: value,
        };
      }

      return previous;
    });
  };

  const handleHomePriceChange = (value: number) => {
    const nextHomePrice = Number.isFinite(value) ? value : 0;
    setHomePrice(nextHomePrice);

    if (downPaymentMode === "percent") {
      const nextAmount = Math.round(
        (nextHomePrice * downPaymentPercent) / 100
      );
      setDownPaymentAmount(nextAmount);
      return;
    }

    const nextPercent =
      nextHomePrice !== 0 ? (downPaymentAmount / nextHomePrice) * 100 : 0;
    setDownPaymentPercent(Number(nextPercent.toFixed(2)));
  };

  const handleDownPaymentPercentChange = (value: number) => {
    const nextPercent = Number.isFinite(value) ? value : 0;
    setDownPaymentMode("percent");
    setDownPaymentPercent(nextPercent);
    const nextAmount = Math.round((homePrice * nextPercent) / 100);
    setDownPaymentAmount(nextAmount);
  };

  const handleDownPaymentAmountChange = (value: number) => {
    const nextAmount = Number.isFinite(value) ? value : 0;
    setDownPaymentMode("amount");
    setDownPaymentAmount(nextAmount);
    const nextPercent = homePrice > 0 ? (nextAmount / homePrice) * 100 : 0;
    setDownPaymentPercent(Number(nextPercent.toFixed(2)));
  };

  const handleTenureUnitChange = (nextUnit: TenureUnit) => {
    if (nextUnit === tenureUnit) {
      return;
    }

    if (nextUnit === "years") {
      setTenureInput(Math.max(1, Math.round(tenureInput / 12)));
    } else {
      setTenureInput(Math.max(12, Math.round(tenureInput * 12)));
    }

    setTenureUnit(nextUnit);
  };

  const updatePrepayment = (key: PrepaymentAmountKey, value: number) => {
    if (key === "extraLumpSum") {
      let nextValue = value;
      let warning: string | null = null;

      if (lumpSumMax !== null && value > lumpSumMax) {
        nextValue = lumpSumMax;
        warning = `It is greater than required money. Available amount: ${formatCurrency(
          lumpSumMax
        )}`;
      }

      setLumpSumWarning(warning);

      setPrepayments((previous) => ({
        ...previous,
        [key]: nextValue,
      }));
      return;
    }

    setPrepayments((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const updateLumpSumMonth = (value: string) => {
    setPrepayments((previous) => ({
      ...previous,
      lumpSumMonth: value,
    }));
    setLumpSumWarning(null);
  };

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-indigo-200/40 blur-[140px]" />
      <div className="pointer-events-none absolute right-0 top-40 h-[420px] w-[420px] rounded-full bg-emerald-200/40 blur-[140px]" />

      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 pb-16 pt-12 lg:px-10">
        <header className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1">
              Smart EMI Planner
            </span>
            <span className="text-slate-400">Home Loan Insights</span>
          </div>
          <h1 className="max-w-3xl font-[var(--font-display)] text-4xl font-semibold leading-tight text-slate-900 md:text-5xl md:leading-tight">
            Home Loan EMI Calculator, built for clarity and confident
            prepayment decisions.
          </h1>
          <p className="max-w-2xl text-sm text-slate-600 md:text-base">
            Model your loan, layer in prepayments, and instantly see savings,
            timeline impact, and an interactive amortization view.
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
          <section className="space-y-6">
            <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Landmark className="h-5 w-5 text-indigo-600" />
                Core Loan Inputs
              </div>
              <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200/70 bg-white/80 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Currency
                    </p>
                    <div className="mt-3">
                      <select
                        value={currency}
                        onChange={(event) =>
                          setCurrency(event.target.value as CurrencyCode)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm outline-none"
                      >
                        {currencyOptions.map((option) => (
                          <option key={option.code} value={option.code}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200/70 bg-white/80 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Start Month
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Used for payoff date (optional)
                    </p>
                    <div className="mt-3">
                      <input
                        type="month"
                        value={startMonth}
                        onChange={(event) =>
                          handleStartMonthChange(event.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm outline-none"
                      />
                    </div>
                  </div>
                </div>
                <InputSlider
                  label="Home Price"
                  value={homePrice}
                  onChange={handleHomePriceChange}
                  step={50000}
                  prefix={currencySymbol}
                  helper={formatCurrency(homePrice)}
                />
                <InputSlider
                  label="Interest Rate"
                  value={interestRate}
                  onChange={setInterestRate}
                  step={0.1}
                  suffix="%"
                  helper={`${formatNumber(interestRate, 2)}% p.a.`}
                />

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Loan Tenure
                      </p>
                      <p className="text-xs text-slate-500">
                        Choose years or months to fine-tune the timeline.
                      </p>
                    </div>
                    <div className="flex items-center rounded-full border border-slate-200 bg-white p-1 text-xs font-semibold text-slate-600">
                      <button
                        type="button"
                        onClick={() => handleTenureUnitChange("years")}
                        className={`rounded-full px-3 py-1 transition ${
                          tenureUnit === "years"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-500"
                        }`}
                      >
                        Years
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTenureUnitChange("months")}
                        className={`rounded-full px-3 py-1 transition ${
                          tenureUnit === "months"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-500"
                        }`}
                      >
                        Months
                      </button>
                    </div>
                  </div>
                  <InputSlider
                    label={
                      tenureUnit === "years"
                        ? "Tenure (Years)"
                        : "Tenure (Months)"
                    }
                    value={tenureInput}
                    onChange={setTenureInput}
                    step={1}
                    helper={`${formatTenure(tenureMonths)} total`}
                  />
                </div>
                <div className="space-y-4 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Down Payment
                      </p>
                      <p className="text-xs text-slate-500">
                        Pick a mode and we will auto-sync the other value.
                      </p>
                    </div>
                    <div className="flex items-center rounded-full border border-slate-200 bg-white p-1 text-xs font-semibold text-slate-600">
                      <button
                        type="button"
                        onClick={() => setDownPaymentMode("percent")}
                        className={`rounded-full px-3 py-1 transition ${
                          downPaymentMode === "percent"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-500"
                        }`}
                      >
                        Down payment (%)
                      </button>
                      <button
                        type="button"
                        onClick={() => setDownPaymentMode("amount")}
                        className={`rounded-full px-3 py-1 transition ${
                          downPaymentMode === "amount"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-500"
                        }`}
                      >
                        Down payment (amount)
                      </button>
                    </div>
                  </div>
                  <InputSlider
                    label="Down payment (%)"
                    value={downPaymentPercent}
                    onChange={handleDownPaymentPercentChange}
                    step={0.1}
                    suffix="%"
                    helper={`${formatNumber(downPaymentPercent, 2)}% of home price`}
                    disabled={downPaymentMode !== "percent"}
                  />
                  <InputSlider
                    label="Down payment (amount)"
                    value={downPaymentAmount}
                    onChange={handleDownPaymentAmountChange}
                    step={10000}
                    prefix={currencySymbol}
                    helper={formatCurrency(downPaymentAmount)}
                    disabled={downPaymentMode !== "amount"}
                  />
                  <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Loan Amount (Calculated)
                    </p>
                    <p className="text-lg font-semibold text-slate-900">
                      {formatCurrency(loanAmount)}
                    </p>
                    <p className="text-xs text-slate-400">
                      Home price - down payment
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-emerald-200/70 bg-emerald-50/70 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                  <PiggyBank className="h-5 w-5" />
                  Prepayment Engine
                </div>
                <button
                  type="button"
                  aria-pressed={prepaymentEnabled}
                  onClick={() => setPrepaymentEnabled((value) => !value)}
                  className={`relative h-7 w-12 rounded-full border transition ${
                    prepaymentEnabled
                      ? "border-emerald-500 bg-emerald-500"
                      : "border-emerald-200 bg-white"
                  }`}
                >
                  <span
                    className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition ${
                      prepaymentEnabled ? "left-6" : "left-1"
                    }`}
                  />
                </button>
              </div>
              <p className="text-xs text-emerald-700">
                Activate optional prepayments to see interest savings and faster
                payoff dates.
              </p>
              <div
                className={`mt-5 space-y-5 ${
                  prepaymentEnabled ? "" : "opacity-70"
                }`}
              >
                <InputSlider
                  label="Extra Monthly Payment"
                  value={prepayments.extraMonthly}
                  onChange={(value) => updatePrepayment("extraMonthly", value)}
                  step={1000}
                  prefix={currencySymbol}
                  helper={formatCurrency(prepayments.extraMonthly)}
                  disabled={!prepaymentEnabled}
                />
                <InputSlider
                  label="Extra Half-Yearly Payment"
                  value={prepayments.extraHalfYearly}
                  onChange={(value) =>
                    updatePrepayment("extraHalfYearly", value)
                  }
                  step={5000}
                  prefix={currencySymbol}
                  helper={formatCurrency(prepayments.extraHalfYearly)}
                  disabled={!prepaymentEnabled}
                />
                <InputSlider
                  label="Extra Yearly Payment"
                  value={prepayments.extraYearly}
                  onChange={(value) => updatePrepayment("extraYearly", value)}
                  step={10000}
                  prefix={currencySymbol}
                  helper={formatCurrency(prepayments.extraYearly)}
                  disabled={!prepaymentEnabled}
                />
                <InputSlider
                  label="One-time Lump Sum"
                  value={prepayments.extraLumpSum}
                  onChange={(value) => updatePrepayment("extraLumpSum", value)}
                  step={10000}
                  prefix={currencySymbol}
                  helper={formatCurrency(prepayments.extraLumpSum)}
                  disabled={!prepaymentEnabled}
                />
                {prepaymentEnabled && lumpSumMax !== null ? (
                  <p
                    className={`text-[11px] font-semibold ${
                      lumpSumWarning ? "text-rose-600" : "text-emerald-700"
                    }`}
                  >
                    Available amount for selected month: {formatCurrency(lumpSumMax)}
                  </p>
                ) : null}
                {lumpSumWarning ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
                    {lumpSumWarning}
                  </div>
                ) : null}
                <div className="rounded-2xl border border-emerald-200/60 bg-white/70 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Lump Sum Month
                  </p>
                  <p className="text-[11px] text-emerald-600">
                    {startMonth
                      ? "Select the month and year for the one-time payment."
                      : "Select which loan month to apply the lump sum."}
                  </p>
                  {startMonth ? (
                    <input
                      type="month"
                      min={startMonth}
                      value={prepayments.lumpSumMonth ?? ""}
                      onChange={(event) =>
                        updateLumpSumMonth(event.target.value)
                      }
                      disabled={!prepaymentEnabled}
                      className="mt-3 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-900 shadow-sm outline-none disabled:cursor-not-allowed disabled:bg-emerald-50"
                    />
                  ) : (
                    <select
                      value={lumpSumIndex}
                      onChange={(event) => {
                        const value = event.target.value;
                        updateLumpSumMonth(value ? `m:${value}` : "");
                      }}
                      disabled={!prepaymentEnabled}
                      className="mt-3 w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-900 shadow-sm outline-none disabled:cursor-not-allowed disabled:bg-emerald-50"
                    >
                      <option value="">Select month</option>
                      {lumpSumOptions.map((month) => (
                        <option key={month} value={month}>
                          Month {month}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <MetricCard
                title="Standard Monthly EMI"
                value={formatCurrency(standard.emi)}
                subtitle={`Based on ${formatTenure(tenureMonths)} tenure.`}
                icon={<Calculator className="h-5 w-5" />}
                tone="primary"
              />
              <MetricCard
                title="Total Principal Amount"
                value={formatCurrency(currentScenario.totalPrincipal)}
                subtitle={
                  prepaymentActive
                    ? "Includes your prepayments."
                    : "Assumes standard schedule."
                }
                icon={<Coins className="h-5 w-5" />}
              />
              <MetricCard
                title="Total Interest Amount"
                value={formatCurrency(currentScenario.totalInterest)}
                subtitle={
                  prepaymentActive
                    ? "Interest after prepayments."
                    : "Interest on standard plan."
                }
                icon={<BarChart3 className="h-5 w-5" />}
              />
              <MetricCard
                title="Total Amount"
                value={formatCurrency(currentScenario.totalPaid)}
                subtitle="Principal + Interest."
                icon={<Landmark className="h-5 w-5" />}
              />
              <MetricCard
                title="Total Interest Saves"
                value={formatCurrency(interestSaved)}
                subtitle={
                  prepaymentActive
                    ? "Compared to standard schedule."
                    : "Enable prepayments to save."}
                icon={<TrendingDown className="h-5 w-5" />}
                tone={prepaymentActive ? "success" : "muted"}
              />
              <MetricCard
                title="Tenure Reduces By"
                value={formatTenure(tenureReduced)}
                subtitle={
                  prepaymentActive
                    ? "Faster payoff timeline."
                    : "Prepayments reduce tenure."}
                icon={<Timer className="h-5 w-5" />}
                tone={prepaymentActive ? "success" : "muted"}
              />
            </div>

            <ChartsPanel
              standard={standard}
              accelerated={accelerated}
              hasPrepayment={showPrepaymentComparison}
              currency={currency}
            />
          </section>
        </div>

        <section className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <LineChart className="h-5 w-5 text-indigo-600" />
            Amortization Summary
          </div>
          <AmortizationTable
            standard={standard}
            accelerated={accelerated}
            hasPrepayment={showPrepaymentComparison}
            currency={currency}
            startMonth={startMonth}
            prepayments={prepayments}
          />
        </section>

        <section className="space-y-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Coins className="h-5 w-5 text-emerald-600" />
            Ownership Add-ons
          </div>

          <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
            <div className="space-y-5 rounded-3xl border border-slate-200/70 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Monthly add-ons (optional)
                </p>
                <p className="text-xs text-slate-500">
                  These are added to your EMI to estimate total monthly outflow.
                </p>
              </div>
              <InputSlider
                label="Property Tax (Monthly)"
                value={propertyTax}
                onChange={setPropertyTax}
                step={100}
                prefix={currencySymbol}
                helper={formatCurrency(propertyTax)}
              />
              <InputSlider
                label="Home Insurance (Monthly)"
                value={homeInsurance}
                onChange={setHomeInsurance}
                step={100}
                prefix={currencySymbol}
                helper={formatCurrency(homeInsurance)}
              />
              <InputSlider
                label="HOA Fees (Monthly)"
                value={hoaFees}
                onChange={setHoaFees}
                step={100}
                prefix={currencySymbol}
                helper={formatCurrency(hoaFees)}
              />
              <InputSlider
                label="Annual Inflation (Optional)"
                value={annualInflationRate}
                onChange={setAnnualInflationRate}
                step={0.1}
                suffix="%"
                helper={`${formatNumber(annualInflationRate, 2)}% yearly`}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <MetricCard
                title="Total Monthly Outflow"
                value={formatCurrency(totalMonthlyOutflow)}
                subtitle="EMI + tax + insurance + HOA."
                icon={<Calculator className="h-5 w-5" />}
                tone="primary"
              />
              <MetricCard
                title="Monthly Add-ons"
                value={formatCurrency(monthlyExtras)}
                subtitle="Starting tax + insurance + HOA."
                icon={<Coins className="h-5 w-5" />}
              />
              <MetricCard
                title="Add-ons Total (Tenure)"
                value={formatCurrency(standardExtrasTotal)}
                subtitle="Inflation-adjusted estimate."
                icon={<Coins className="h-5 w-5" />}
              />
              <MetricCard
                title="Standard Total Amount"
                value={formatCurrency(standardAllInTotal)}
                subtitle="Principal + interest + add-ons."
                icon={<Landmark className="h-5 w-5" />}
              />
              <MetricCard
                title="Standard Total Interest"
                value={formatCurrency(standard.totalInterest)}
                subtitle="Interest over full tenure."
                icon={<BarChart3 className="h-5 w-5" />}
              />
              <MetricCard
                title={
                  prepaymentActive
                    ? "With Prepayments Total Amount"
                    : "Amortization Total Amount"
                }
                value={formatCurrency(acceleratedAllInTotal)}
                subtitle="Principal + interest + add-ons."
                icon={<Landmark className="h-5 w-5" />}
                tone={prepaymentActive ? "success" : "default"}
              />
              <MetricCard
                title={
                  prepaymentActive
                    ? "With Prepayments Total Interest"
                    : "Amortization Total Interest"
                }
                value={formatCurrency(accelerated.totalInterest)}
                subtitle="Interest after prepayments."
                icon={<TrendingDown className="h-5 w-5" />}
                tone={prepaymentActive ? "success" : "default"}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
