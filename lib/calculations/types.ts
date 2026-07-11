import type { SimulationInput } from "@/lib/validations";

export type CalculationInput = SimulationInput;

export type MonthlyPoint = {
  month: number;
  consortium: number | null;
  financing: number | null;
  selic: number | null;
  fii: number | null;
};

export type ConsortiumResult = {
  grossCredit: number;
  embeddedBid: number;
  embeddedBidRate: number;
  ownBid: number;
  netCreditForProperty: number;
  installmentBalance: number;
  firstInstallment: number;
  fullInstallment: number;
  postContemplationInstallment: number;
  totalPaid: number;
  monetaryCorrection: number;
  economyVsFinancing: number;
  contemplationMonth: number;
  monthlySeries: number[];
};

export type FinancingResult = {
  termMonths: number;
  financedAmount: number;
  firstInstallment: number;
  lastInstallment: number;
  totalPaid: number;
  interestPaid: number;
  monthlySeries: number[];
};

export type InvestmentResult = {
  name: "Selic/CDI" | "FIIs";
  monthlyRate: number;
  timeToTarget: number | null;
  totalInvested: number;
  finalWealth: number;
  dividendYieldAnnual?: number;
  monthlySeries: Array<number | null>;
};

export type ComparisonResult = {
  input: CalculationInput;
  consortium: ConsortiumResult;
  financing: FinancingResult;
  selic: InvestmentResult;
  fii: InvestmentResult;
  investmentMonthlyContribution: number;
  chartData: MonthlyPoint[];
  rows: Array<{
    strategy: string;
    entry: number;
    installment: number;
    term: string;
    result: string;
  }>;
};
