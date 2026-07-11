import { annualToMonthly, financialConfig } from "@/lib/config";
import type { CalculationInput, ConsortiumResult } from "./types";

export function calculateConsortium(input: CalculationInput): ConsortiumResult {
  const embeddedBidRate = input.useEmbeddedBid
    ? financialConfig.consortium.embeddedBidRate
    : 0;
  const correctionRate = annualToMonthly(
    financialConfig.consortium.monetaryCorrectionAnnual
  );
  const adminRate = annualToMonthly(financialConfig.consortium.adminFeeAnnual);
  const reserveRate = annualToMonthly(financialConfig.consortium.reserveFundAnnual);
  const insuranceRate = annualToMonthly(
    financialConfig.consortium.postContemplationInsuranceAnnual
  );
  const halfInstallmentFactor =
    financialConfig.consortium.halfInstallmentUntilContemplation;

  const grossCredit = input.propertyValue / (1 - embeddedBidRate);
  const embeddedBid = grossCredit * embeddedBidRate;
  const netCreditForProperty = grossCredit - embeddedBid;
  const ownBid = Math.min(input.downPayment, netCreditForProperty);
  const installmentBalance = Math.max(netCreditForProperty - ownBid, 0);

  let correctedGrossCredit = grossCredit;
  let correctedInstallmentBalance = installmentBalance;
  let totalPaid = ownBid;
  const monthlySeries: number[] = [];

  for (let month = 1; month <= input.termMonths; month += 1) {
    correctedGrossCredit *= 1 + correctionRate;
    correctedInstallmentBalance *= 1 + correctionRate;

    const principalInstallment = correctedInstallmentBalance / input.termMonths;
    const fees = correctedGrossCredit * (adminRate + reserveRate);
    const insurance =
      month >= input.contemplationMonth ? correctedGrossCredit * insuranceRate : 0;
    const fullInstallment = principalInstallment + fees + insurance;
    const installment =
      month < input.contemplationMonth
        ? fullInstallment * halfInstallmentFactor
        : fullInstallment;

    totalPaid += installment;
    monthlySeries.push(totalPaid);
  }

  const correctedGrossCreditEnd =
    grossCredit * Math.pow(1 + correctionRate, input.termMonths);
  const firstGrossCredit = grossCredit * (1 + correctionRate);
  const firstBalance = installmentBalance * (1 + correctionRate);
  const firstFullInstallment =
    firstBalance / input.termMonths + firstGrossCredit * (adminRate + reserveRate);
  const firstInstallment = firstFullInstallment * halfInstallmentFactor;
  const contemplationGrossCredit =
    grossCredit * Math.pow(1 + correctionRate, input.contemplationMonth);
  const contemplationBalance =
    installmentBalance * Math.pow(1 + correctionRate, input.contemplationMonth);
  const postContemplationInstallment =
    contemplationBalance / input.termMonths +
    contemplationGrossCredit * (adminRate + reserveRate + insuranceRate);

  return {
    grossCredit,
    embeddedBid,
    embeddedBidRate,
    ownBid,
    netCreditForProperty,
    installmentBalance,
    firstInstallment,
    fullInstallment: firstFullInstallment,
    postContemplationInstallment,
    totalPaid,
    monetaryCorrection: correctedGrossCreditEnd - grossCredit,
    economyVsFinancing: 0,
    contemplationMonth: input.contemplationMonth,
    monthlySeries
  };
}
