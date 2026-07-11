import { annualToMonthly, financialConfig } from "@/lib/config";
import type { CalculationInput, FinancingResult } from "./types";

export function calculateFinancing(input: CalculationInput): FinancingResult {
  const termMonths = financialConfig.financing.termMonths;
  const financedAmount = input.propertyValue - input.downPayment;
  const monthlyInterest = annualToMonthly(
    financialConfig.financing.interestAnnual + financialConfig.financing.trAnnual
  );
  const amortization = financedAmount / termMonths;
  let balance = financedAmount;
  let totalPaid = input.downPayment;
  let firstInstallment = 0;
  let lastInstallment = 0;
  const monthlySeries: number[] = [];

  for (let month = 1; month <= termMonths; month += 1) {
    const interest = balance * monthlyInterest;
    const fees = input.propertyValue * financialConfig.financing.insuranceAndFeesMonthlyRate;
    const installment = amortization + interest + fees;
    if (month === 1) firstInstallment = installment;
    if (month === termMonths) lastInstallment = installment;
    totalPaid += installment;
    balance = Math.max(0, balance - amortization);
    monthlySeries.push(totalPaid);
  }

  return {
    termMonths,
    financedAmount,
    firstInstallment,
    lastInstallment,
    totalPaid,
    interestPaid: totalPaid - input.downPayment - financedAmount,
    monthlySeries
  };
}
