"use client";

import {
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  Home,
  Landmark,
  LineChart,
  PiggyBank,
  WalletCards
} from "lucide-react";
import { ComparisonChart } from "@/components/charts/comparison-chart";
import { LeadCaptureForm } from "@/components/forms/lead-capture-form";
import type { ComparisonResult } from "@/lib/calculations/types";
import type { WizardLeadInput } from "@/lib/validations";
import { formatCurrency, formatMonths, formatPercent } from "@/lib/utils";

export function ResultsDashboard({
  result,
  lead,
  reportStatus
}: {
  result: ComparisonResult;
  lead: WizardLeadInput;
  reportStatus: "idle" | "sending" | "success" | "error";
}) {
  return (
    <section className="grid gap-6" aria-live="polite">
      <LeadCaptureForm result={result} lead={lead} reportStatus={reportStatus} />
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-soft">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-si-blue">
              <BarChart3 className="h-4 w-4" />
              Dashboard de resultado
            </div>
            <h2 className="mt-2 text-2xl font-bold text-si-navy">
              Comparativo das quatro estratégias
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-600">
            Valores estimados com base nas premissas atuais. Use como diagnóstico
            inicial para uma conversa consultiva.
          </p>
        </div>
        <div className="mt-6">
          <ComparisonChart data={result.chartData} />
        </div>
      </div>

      <StrategyExplanation result={result} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <SummaryCard
          icon={<CheckCircle2 className="h-5 w-5" />}
          label="Economia vs financiamento"
          value={formatCurrency(result.consortium.economyVsFinancing)}
          tone="green"
        />
        <SummaryCard
          icon={<Home className="h-5 w-5" />}
          label="Total pago consórcio"
          value={formatCurrency(result.consortium.totalPaid)}
        />
        <SummaryCard
          icon={<CircleDollarSign className="h-5 w-5" />}
          label="Total pago financiamento"
          value={formatCurrency(result.financing.totalPaid)}
          tone="orange"
        />
        <SummaryCard
          icon={<Clock className="h-5 w-5" />}
          label="Tempo via Selic"
          value={formatMonths(result.selic.timeToTarget)}
        />
        <SummaryCard
          icon={<Clock className="h-5 w-5" />}
          label="Tempo via FIIs"
          value={formatMonths(result.fii.timeToTarget)}
        />
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-soft">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-lg font-bold text-si-navy">Comparativo geral</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Estratégia</th>
                <th className="px-5 py-3">Entrada</th>
                <th className="px-5 py-3">Parcela/Aporte</th>
                <th className="px-5 py-3">Prazo</th>
                <th className="px-5 py-3">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => (
                <tr key={row.strategy} className="border-t border-slate-100">
                  <td className="px-5 py-4 font-semibold text-si-navy">{row.strategy}</td>
                  <td className="px-5 py-4">{formatCurrency(row.entry)}</td>
                  <td className="px-5 py-4">{formatCurrency(row.installment)}</td>
                  <td className="px-5 py-4">{row.term}</td>
                  <td className="px-5 py-4">{row.result}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <DetailCard
          title="Consórcio"
          items={[
            ["Crédito total contratado", formatCurrency(result.consortium.grossCredit)],
            [
              "Lance embutido",
              `${formatCurrency(result.consortium.embeddedBid)} (${formatPercent(
                result.consortium.embeddedBidRate
              )})`
            ],
            ["Lance próprio", formatCurrency(result.consortium.ownBid)],
            ["Saldo parcelado", formatCurrency(result.consortium.installmentBalance)],
            ["Primeira meia parcela", formatCurrency(result.consortium.firstInstallment)],
            [
              "Parcela após contemplação",
              formatCurrency(result.consortium.postContemplationInstallment)
            ],
            ["Total pago", formatCurrency(result.consortium.totalPaid)],
            ["Correção monetaria", formatCurrency(result.consortium.monetaryCorrection)],
            ["Economia", formatCurrency(result.consortium.economyVsFinancing)],
            ["Contemplação estimada", formatMonths(result.consortium.contemplationMonth)]
          ]}
        />
        <DetailCard
          title="Financiamento"
          items={[
            ["Valor financiado", formatCurrency(result.financing.financedAmount)],
            ["Primeira parcela", formatCurrency(result.financing.firstInstallment)],
            ["Última parcela", formatCurrency(result.financing.lastInstallment)],
            ["Total pago", formatCurrency(result.financing.totalPaid)],
            ["Juros pagos", formatCurrency(result.financing.interestPaid)]
          ]}
        />
        <DetailCard
          title="Tesouro Selic"
          items={[
            ["Tempo até o imóvel", formatMonths(result.selic.timeToTarget)],
            ["Total investido", formatCurrency(result.selic.totalInvested)],
            ["Patrimônio final", formatCurrency(result.selic.finalWealth)],
            ["Rentabilidade mensal", formatPercent(result.selic.monthlyRate)]
          ]}
        />
        <DetailCard
          title="FIIs"
          items={[
            ["Tempo até patrimônio", formatMonths(result.fii.timeToTarget)],
            ["Dividend yield", formatPercent(result.fii.dividendYieldAnnual ?? 0)],
            ["Total investido", formatCurrency(result.fii.totalInvested)],
            ["Patrimônio final", formatCurrency(result.fii.finalWealth)]
          ]}
        />
      </div>

      
    </section>
  );
}

function StrategyExplanation({ result }: { result: ComparisonResult }) {
  const consortiumEconomy = formatCurrency(
    Math.max(result.consortium.economyVsFinancing, 0)
  );
  const selicTime = formatMonths(result.selic.timeToTarget);
  const fiiTime = formatMonths(result.fii.timeToTarget);
  const investmentContribution = formatCurrency(result.investmentMonthlyContribution);
  const consortiumText = result.consortium.embeddedBidRate
    ? `Você não recebe o imóvel imediatamente, mas entra pagando meia parcela de ${formatCurrency(
        result.consortium.firstInstallment
      )} até a contemplação. Para comprar o imóvel desejado com lance embutido, o crédito contratado é de ${formatCurrency(
        result.consortium.grossCredit
      )}, pois ${formatCurrency(
        result.consortium.embeddedBid
      )} ficam reservados como lance. Se for contemplado por sorteio no mês ${
        result.consortium.contemplationMonth
      }, não usa esse lance embutido e pode contar com um crédito maior para negociar. Se a contemplação vier pelo lance, você antecipa o imóvel nesse período e economiza ${consortiumEconomy} em relação ao financiamento.`
    : `Você não recebe o imóvel imediatamente, mas entra pagando meia parcela de ${formatCurrency(
        result.consortium.firstInstallment
      )} até a contemplação. Nesta simulação, o crédito contratado acompanha o valor do imóvel, sem reservar 30% para lance embutido. Se for contemplado no mês ${
        result.consortium.contemplationMonth
      }, você passa a ter acesso ao crédito e economiza ${consortiumEconomy} em relação ao financiamento.`;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-soft">
      <div className="flex items-center gap-2 text-sm font-semibold text-si-blue">
        <LineChart className="h-4 w-4" />
        Como ler esta simulação
      </div>
      <h3 className="mt-2 text-xl font-bold text-si-navy">
        O que cada estratégia significa na prática
      </h3>
      <div className="mt-5 grid gap-4 lg:grid-cols-4">
        <ExplanationCard
          icon={<Landmark className="h-5 w-5" />}
          title="Consórcio"
          text={consortiumText}
        />
        <ExplanationCard
          icon={<WalletCards className="h-5 w-5" />}
          title="Financiamento"
          text={`Você compra o imóvel agora, mas assume uma divida longa de ${
            result.financing.termMonths
          } meses. Nesta simulação, a primeira parcela fica em ${formatCurrency(
            result.financing.firstInstallment
          )} e o custo total estimado chega a ${formatCurrency(
            result.financing.totalPaid
          )}, com ${formatCurrency(result.financing.interestPaid)} em juros e encargos.`}
        />
        <ExplanationCard
          icon={<PiggyBank className="h-5 w-5" />}
          title="CDI/Selic"
          text={
            result.selic.timeToTarget
              ? `Aqui você adia a compra e investe mês a mês o mêsmo valor da parcela do consórcio: ${investmentContribution}. Com esse aporte, precisaria investir por ${selicTime} para chegar ao valor do imóvel. Ao comprar, esse patrimônio investido vira o próprio pagamento do bem.`
              : `Aqui você adia a compra e investe mês a mês o mêsmo valor da parcela do consórcio: ${investmentContribution}. Com esse aporte, o valor do imóvel não foi atingido dentro do horizonte simulado, então seria necessário aumentar o aporte, alongar o prazo ou rever o objetivo.`
          }
        />
        <ExplanationCard
          icon={<CircleDollarSign className="h-5 w-5" />}
          title="FIIs"
          text={
            result.fii.timeToTarget
              ? `Nos FIIs, você também posterga a compra e investe mês a mês o valor equivalente a parcela do consórcio: ${investmentContribution}. Nesta simulação, o tempo para atingir o valor do imóvel é ${fiiTime}; na compra, o patrimônio investido deixa a carteira e passa para o imóvel.`
              : `Nos FIIs, você também posterga a compra e investe mês a mês o valor equivalente a parcela do consórcio: ${investmentContribution}. Mesmo assim, o valor do imóvel não foi atingido dentro do horizonte simulado.`
          }
        />
      </div>
    </div>
  );
}

function ExplanationCard({
  icon,
  title,
  text
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <article className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="text-si-blue">{icon}</div>
      <h4 className="mt-3 text-base font-bold text-si-navy">{title}</h4>
      <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
    </article>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  tone = "blue"
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: "blue" | "green" | "orange";
}) {
  const color =
    tone === "green" ? "text-si-green" : tone === "orange" ? "text-si-orange" : "text-si-blue";

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-soft">
      <div className={color}>{icon}</div>
      <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-1 text-xl font-bold text-si-navy">{value}</div>
    </div>
  );
}

function DetailCard({ title, items }: { title: string; items: string[][] }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-soft">
      <h3 className="text-lg font-bold text-si-navy">{title}</h3>
      <dl className="mt-4 grid gap-3">
        {items.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 border-t border-slate-100 pt-3">
            <dt className="text-sm text-slate-500">{label}</dt>
            <dd className="text-right text-sm font-semibold text-si-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
