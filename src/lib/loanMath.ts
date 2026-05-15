export type LoanInputs = {
  principal: number;
  annualRate: number;
  tenureMonths: number;
  startMonth?: string;
};

export type PrepaymentInputs = {
  extraMonthly: number;
  extraYearly: number;
  extraHalfYearly: number;
  extraLumpSum: number;
  lumpSumMonth?: string;
};

export type MonthlyPayment = {
  month: number;
  interestPaid: number;
  principalPaid: number;
  extraPaid: number;
  extraMonthlyPaid: number;
  extraHalfYearlyPaid: number;
  extraYearlyPaid: number;
  extraLumpSumPaid: number;
  totalPaid: number;
  remainingBalance: number;
};

export type YearlySummary = {
  year: number;
  interestPaid: number;
  principalPaid: number;
  totalPaid: number;
  remainingBalance: number;
};

export type LoanScenario = {
  emi: number;
  totalInterest: number;
  totalPrincipal: number;
  totalPaid: number;
  tenureMonths: number;
  monthlySchedule: MonthlyPayment[];
  yearlySchedule: YearlySummary[];
};

export const emptyPrepayments: PrepaymentInputs = {
  extraMonthly: 0,
  extraYearly: 0,
  extraHalfYearly: 0,
  extraLumpSum: 0,
  lumpSumMonth: "",
};

export function hasPrepayment(prepayments: PrepaymentInputs): boolean {
  return (
    prepayments.extraMonthly > 0 ||
    prepayments.extraYearly > 0 ||
    prepayments.extraHalfYearly > 0 ||
    prepayments.extraLumpSum > 0
  );
}

export function calculateEmi(
  principal: number,
  annualRate: number,
  tenureMonths: number
): number {
  if (!Number.isFinite(principal) || principal <= 0) {
    return 0;
  }

  if (!Number.isFinite(tenureMonths) || tenureMonths <= 0) {
    return 0;
  }

  const monthlyRate = annualRate / 1200;
  if (monthlyRate === 0) {
    return principal / tenureMonths;
  }

  const rateFactor = Math.pow(1 + monthlyRate, tenureMonths);
  return (principal * monthlyRate * rateFactor) / (rateFactor - 1);
}

export function calculateLoanScenarios(
  inputs: LoanInputs,
  prepayments: PrepaymentInputs
): { standard: LoanScenario; accelerated: LoanScenario } {
  const standard = buildScenario(inputs, emptyPrepayments);
  if (!hasPrepayment(prepayments)) {
    return { standard, accelerated: standard };
  }

  const accelerated = buildScenario(inputs, prepayments);
  return { standard, accelerated };
}

function buildScenario(
  inputs: LoanInputs,
  prepayments: PrepaymentInputs
): LoanScenario {
  const principal = sanitizeNumber(inputs.principal);
  const tenureMonths = Math.max(
    1,
    Math.round(sanitizeNumber(inputs.tenureMonths))
  );
  const annualRate = Math.max(0, sanitizeNumber(inputs.annualRate));
  const startMonth = inputs.startMonth;

  const monthlyRate = annualRate / 1200;
  const emi = calculateEmi(principal, annualRate, tenureMonths);

  let balance = principal;
  let month = 1;
  const monthlySchedule: MonthlyPayment[] = [];

  while (balance > 0 && month <= tenureMonths + 600) {
    const interest = monthlyRate === 0 ? 0 : balance * monthlyRate;
    const basePrincipal = Math.max(0, Math.min(balance, emi - interest));
    const extraBreakdown = getExtraBreakdown(prepayments, month, startMonth);
    const maxExtra = Math.max(0, balance - basePrincipal);
    const appliedExtras = capExtraBreakdown(extraBreakdown, maxExtra);
    const extraPaid = appliedExtras.total;

    const principalPaid = basePrincipal + extraPaid;
    const totalPaid = principalPaid + interest;

    balance = Math.max(0, balance - principalPaid);

    monthlySchedule.push({
      month,
      interestPaid: interest,
      principalPaid: basePrincipal,
      extraPaid,
      extraMonthlyPaid: appliedExtras.monthly,
      extraHalfYearlyPaid: appliedExtras.halfYearly,
      extraYearlyPaid: appliedExtras.yearly,
      extraLumpSumPaid: appliedExtras.lumpSum,
      totalPaid,
      remainingBalance: balance,
    });

    month += 1;

    if (monthlyRate === 0 && balance <= 0) {
      break;
    }
  }

  const totalInterest = monthlySchedule.reduce(
    (sum, entry) => sum + entry.interestPaid,
    0
  );
  const totalPrincipal = monthlySchedule.reduce(
    (sum, entry) => sum + entry.principalPaid + entry.extraPaid,
    0
  );
  const totalPaid = totalInterest + totalPrincipal;
  const yearlySchedule = summarizeYearly(monthlySchedule);

  return {
    emi,
    totalInterest,
    totalPrincipal,
    totalPaid,
    tenureMonths: monthlySchedule.length,
    monthlySchedule,
    yearlySchedule,
  };
}

type ExtraBreakdown = {
  monthly: number;
  halfYearly: number;
  yearly: number;
  lumpSum: number;
  total: number;
};

function getExtraBreakdown(
  prepayments: PrepaymentInputs,
  month: number,
  startMonth?: string
): ExtraBreakdown {
  const calendarMonth = getCalendarMonth(startMonth, month);
  const lumpSumMonthIndex = resolveLumpSumMonthIndex(
    prepayments.lumpSumMonth,
    startMonth
  );

  const monthly = prepayments.extraMonthly > 0 ? prepayments.extraMonthly : 0;
  const halfYearly =
    prepayments.extraHalfYearly > 0 &&
    (calendarMonth === 6 || calendarMonth === 12)
      ? prepayments.extraHalfYearly
      : 0;
  const yearly =
    prepayments.extraYearly > 0 && calendarMonth === 12
      ? prepayments.extraYearly
      : 0;
  const lumpSum =
    prepayments.extraLumpSum > 0 &&
    lumpSumMonthIndex !== null &&
    month === lumpSumMonthIndex
      ? prepayments.extraLumpSum
      : 0;

  const total = monthly + halfYearly + yearly + lumpSum;

  return {
    monthly,
    halfYearly,
    yearly,
    lumpSum,
    total,
  };
}

function capExtraBreakdown(
  breakdown: ExtraBreakdown,
  maxExtra: number
): ExtraBreakdown {
  if (maxExtra <= 0 || breakdown.total <= 0) {
    return {
      monthly: 0,
      halfYearly: 0,
      yearly: 0,
      lumpSum: 0,
      total: 0,
    };
  }

  let remaining = maxExtra;
  const apply = (value: number) => {
    const applied = Math.min(value, remaining);
    remaining -= applied;
    return applied;
  };

  const monthly = apply(breakdown.monthly);
  const halfYearly = apply(breakdown.halfYearly);
  const yearly = apply(breakdown.yearly);
  const lumpSum = apply(breakdown.lumpSum);
  const total = monthly + halfYearly + yearly + lumpSum;

  return {
    monthly,
    halfYearly,
    yearly,
    lumpSum,
    total,
  };
}

function summarizeYearly(monthlySchedule: MonthlyPayment[]): YearlySummary[] {
  const yearly: YearlySummary[] = [];

  monthlySchedule.forEach((entry) => {
    const year = Math.ceil(entry.month / 12);
    const current = yearly[year - 1];

    if (!current) {
      yearly.push({
        year,
        interestPaid: entry.interestPaid,
        principalPaid: entry.principalPaid + entry.extraPaid,
        totalPaid: entry.totalPaid,
        remainingBalance: entry.remainingBalance,
      });
      return;
    }

    current.interestPaid += entry.interestPaid;
    current.principalPaid += entry.principalPaid + entry.extraPaid;
    current.totalPaid += entry.totalPaid;
    current.remainingBalance = entry.remainingBalance;
  });

  return yearly;
}

function sanitizeNumber(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return value;
}

type YearMonth = {
  year: number;
  month: number;
};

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

function getCalendarMonth(startMonth: string | undefined, offsetMonth: number) {
  const start = parseYearMonth(startMonth) ?? { year: 2000, month: 1 };
  const zeroBased = start.month - 1 + (offsetMonth - 1);
  return ((zeroBased % 12) + 12) % 12 + 1;
}

function resolveLumpSumMonthIndex(
  lumpSumMonth: string | undefined,
  startMonth: string | undefined
): number | null {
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
}
