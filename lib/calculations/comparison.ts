import { formatCurrency, formatMonths } from "@/lib/utils";
import type { CalculationInput, ComparisonResult } from "./types";
import { calculateConsortium } from "./consortium";
import { calculateFinancing } from "./financing";
import { calculateInvestment } from "./investment";

export function calculateComparison(input: CalculationInput): ComparisonResult {
  const financing = calculateFinancing(input);
  const consortiumBase = calculateConsortium(input);
  const horizonMonths = Math.max(input.termMonths, financing.termMonths);
  const consortium = {
    ...consortiumBase,
    economyVsFinancing: financing.totalPaid - consortiumBase.totalPaid
  };
  const investmentMonthlyContribution = consortium.firstInstallment;
  const investmentInput = {
    ...input,
    monthlyInvestment: investmentMonthlyContribution
  };
  const selic = calculateInvestment(investmentInput, "selic", horizonMonths);
  const fii = calculateInvestment(investmentInput, "fii", horizonMonths);

  const chartData = Array.from({ length: horizonMonths }, (_, index) => ({
    month: index + 1,
    consortium: consortium.monthlySeries[index] ?? null,
    financing: financing.monthlySeries[index] ?? null,
    selic: selic.monthlySeries[index] ?? null,
    fii: fii.monthlySeries[index] ?? null
  }));

  return {
    input,
    consortium,
    financing,
    selic,
    fii,
    investmentMonthlyContribution,
    chartData,
    rows: [
      {
        strategy: "Consórcio",
        entry: consortium.ownBid,
        installment: consortium.firstInstallment,
        term: `${input.termMonths} meses`,
        result: `${formatCurrency(consortium.totalPaid)} pagos`
      },
      {
        strategy: "Financiamento",
        entry: input.downPayment,
        installment: financing.firstInstallment,
        term: `${financing.termMonths} meses`,
        result: `${formatCurrency(financing.totalPaid)} pagos`
      },
      {
        strategy: "Selic/CDI",
        entry: input.downPayment,
        installment: investmentMonthlyContribution,
        term: formatMonths(selic.timeToTarget),
        result: `${formatCurrency(selic.finalWealth)} de patrimônio`
      },
      {
        strategy: "FIIs",
        entry: input.downPayment,
        installment: investmentMonthlyContribution,
        term: formatMonths(fii.timeToTarget),
        result: `${formatCurrency(fii.finalWealth)} de patrimônio`
      }
    ]
  };
}
