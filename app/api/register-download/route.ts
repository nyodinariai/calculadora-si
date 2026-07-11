import { NextResponse } from "next/server";
import { Resend } from "resend";
import type { ComparisonResult } from "@/lib/calculations/types";
import { downloadLeadSchema } from "@/lib/validations";
import { formatCurrency, formatMonths } from "@/lib/utils";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const lead = downloadLeadSchema.safeParse(body?.lead);

  if (!lead.success || !body?.result) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const consultantEmail = process.env.SI_CONSULTANT_EMAIL;

  if (!apiKey || !from || !consultantEmail) {
    return NextResponse.json({ ok: true, skipped: "env de e-mail ausente" });
  }

  const result = body.result as ComparisonResult;
  const resend = new Resend(apiKey);

  await resend.emails.send({
    from,
    to: consultantEmail,
    subject: "Novo Download - Simulador Patrimonial",
    html: `
      <div style="font-family:Arial,sans-serif;color:#122033;line-height:1.55;max-width:680px;margin:0 auto;">
        <h1>Novo Download - Simulador Patrimonial</h1>
        <p><strong>Nome:</strong> ${lead.data.name}<br />
        <strong>WhatsApp:</strong> ${lead.data.phone}</p>
        <h2>Resumo da simulação</h2>
        <table style="width:100%;border-collapse:collapse;margin:20px 0;">
          <tr><td style="${cellStyle()}">Valor do imóvel</td><td style="${cellStyle()}">${formatCurrency(result.input.propertyValue)}</td></tr>
          <tr><td style="${cellStyle()}">Entrada</td><td style="${cellStyle()}">${formatCurrency(result.input.downPayment)}</td></tr>
          <tr><td style="${cellStyle()}">Prazo do consórcio</td><td style="${cellStyle()}">${result.input.termMonths} meses</td></tr>
          <tr><td style="${cellStyle()}">Prazo do financiamento</td><td style="${cellStyle()}">${result.financing.termMonths} meses</td></tr>
          <tr><td style="${cellStyle()}">Aporte mensal em Selic/CDI e FIIs</td><td style="${cellStyle()}">${formatCurrency(result.investmentMonthlyContribution)}</td></tr>
          <tr><td style="${cellStyle()}">Total pago consórcio</td><td style="${cellStyle()}">${formatCurrency(result.consortium.totalPaid)}</td></tr>
          <tr><td style="${cellStyle()}">Total pago financiamento</td><td style="${cellStyle()}">${formatCurrency(result.financing.totalPaid)}</td></tr>
          <tr><td style="${cellStyle()}">Economia vs financiamento</td><td style="${cellStyle()}">${formatCurrency(result.consortium.economyVsFinancing)}</td></tr>
          <tr><td style="${cellStyle()}">Tempo via Selic</td><td style="${cellStyle()}">${formatMonths(result.selic.timeToTarget)}</td></tr>
          <tr><td style="${cellStyle()}">Tempo via FIIs</td><td style="${cellStyle()}">${formatMonths(result.fii.timeToTarget)}</td></tr>
        </table>
      </div>
    `
  });

  return NextResponse.json({ ok: true });
}

function cellStyle() {
  return "border:1px solid #e2e8f0;padding:10px;text-align:left;";
}
