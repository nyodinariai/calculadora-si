export const financialConfig = {
  consortium: {
    adminFeeAnnual: 0.018,
    reserveFundAnnual: 0.003,
    monetaryCorrectionAnnual: 0.045,
    postContemplationInsuranceAnnual: 0.002,
    halfInstallmentUntilContemplation: 0.5,
    embeddedBidRate: 0.3
  },
  financing: {
    termMonths: 420,
    interestAnnual: 0.155,
    trAnnual: 0.018,
    insuranceAndFeesMonthlyRate: 0.00035
  },
  investments: {
    cdiAnnual: 0.105,
    selicNetAnnual: 0.087,
    fiiAppreciationAnnual: 0.035,
    fiiDividendYieldAnnual: 0.09
  },
  email: {
    whatsappUrl:
      process.env.NEXT_PUBLIC_WHATSAPP_URL ??
      "https://wa.me/5500000000000?text=Ola%2C%20fiz%20a%20simulação%20patrimonial%20e%20quero%20conversar%20com%20um%20especialista."
  }
};

export function annualToMonthly(rate: number) {
  return Math.pow(1 + rate, 1 / 12) - 1;
}
