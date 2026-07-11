import { annualToMonthly, financialConfig } from "@/lib/config";
import type { CalculationInput, InvestmentResult } from "./types";

type InvestmentKind = "selic" | "fii";

export function calculateInvestment(
  input: CalculationInput,
  kind: InvestmentKind,
  horizonMonths = input.termMonths
): InvestmentResult {
  const isFii = kind === "fii";
  const annualRate = isFii
    ? financialConfig.investments.fiiAppreciationAnnual +
      financialConfig.investments.fiiDividendYieldAnnual
    : financialConfig.investments.selicNetAnnual;
  const monthlyRate = annualToMonthly(annualRate);

  let wealth = input.downPayment;
  let totalInvested = input.downPayment;
  let timeToTarget: number | null = null;
  const monthlySeries: Array<number | null> = [];

  for (let month = 1; month <= horizonMonths; month += 1) {
    if (timeToTarget) {
      monthlySeries.push(null);
      continue;
    }

    wealth = wealth * (1 + monthlyRate) + input.monthlyInvestment;
    totalInvested += input.monthlyInvestment;
    if (!timeToTarget && wealth >= input.propertyValue) {
      timeToTarget = month;
    }
    monthlySeries.push(wealth);
  }

  return {
    name: isFii ? "FIIs" : "Selic/CDI",
    monthlyRate,
    timeToTarget,
    totalInvested,
    finalWealth: wealth,
    dividendYieldAnnual: isFii
      ? financialConfig.investments.fiiDividendYieldAnnual
      : undefined,
    monthlySeries
  };
}
