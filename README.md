# Home Loan EMI Calculator

A responsive, visual EMI dashboard built with Next.js, Tailwind CSS, Recharts, and Lucide.

## Features

- Manual loan inputs with live calculations
- Optional prepayments (monthly, half-yearly, yearly, lump sum) with validation
- Metrics for EMI, totals, savings, and tenure reduction
- Charts for principal vs interest, comparisons, and balance amortization
- Amortization schedule with yearly/monthly toggle and CSV export

## Development

```bash
npm run dev
```

## Build

```bash
npm run build
npm run start
```

## Project Notes

- Loan calculations live in src/lib/loanMath.ts
- UI components live in src/components
- Main UI lives in src/app/page.tsx
