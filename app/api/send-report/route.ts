import { NextResponse } from "next/server";
import { Resend } from "resend";
import { financialConfig } from "@/lib/config";
import type { ComparisonResult } from "@/lib/calculations/types";
import { formatCurrency, formatMonths } from "@/lib/utils";
import { leadSchema, pdfAttachmentSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const lead = leadSchema.safeParse(body?.lead);
  const pdfAttachment = pdfAttachmentSchema.safeParse(body?.pdfAttachment);

  if (!lead.success || !pdfAttachment.success || !body?.result) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const result = body.result as ComparisonResult;
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ ok: true, skipped: "RESEND_API_KEY ausente" });
  }

  const resend = new Resend(apiKey);
  const from = process.env.EMAIL_FROM;
  const consultantEmail = process.env.SI_CONSULTANT_EMAIL;

  if (!from || !consultantEmail) {
    return NextResponse.json(
      { error: "Variáveis EMAIL_FROM e SI_CONSULTANT_EMAIL são obrigatórias" },
      { status: 500 }
    );
  }

  await Promise.all([
    resend.emails.send({
      from,
      to: lead.data.email,
      subject: "Seu comparativo patrimonial está pronto.",
      html: buildClientEmail(result),
      attachments: [
        {
          filename: pdfAttachment.data.filename,
          content: pdfAttachment.data.content
        }
      ]
    }),
    resend.emails.send({
      from,
      to: consultantEmail,
      subject: "Novo Lead - Simulador Patrimonial",
      html: buildConsultantEmail(lead.data, result)
    })
  ]);

  return NextResponse.json({ ok: true });
}

function buildClientEmail(result: ComparisonResult) {
  return wrapEmail(`
    <h1>Seu comparativo patrimonial está pronto.</h1>
    <p>Obrigado por realizar sua simulação com a SI Consórcios.</p>
    <p>Comprar, construir ou investir em um imóvel não deveria ser uma decisão tomada apenas pela menor parcela do mês. Uma boa escolha considera custo total, prazo, liquidez, capacidade de pagamento, risco e o impacto dessa decisão na construção do seu patrimônio.</p>
    <p>Por isso, este comparativo olha para quatro caminhos: consórcio, financiamento, Selic/CDI e FIIs. Cada estratégia tem uma função diferente. O financiamento antecipa a posse, mas costuma elevar bastante o custo total. A Selic/CDI preserva liquidez, mas exige disciplina e adia a compra. FIIs podem construir renda e exposição imobiliária, mas sofrem oscilações. O consórcio, quando bem planejado, pode ser uma alternativa eficiente para alavancar patrimônio com menor peso de juros.</p>
    <p>A SI pode ajudar você a transformar esses números em uma estratégia prática: definir o crédito ideal, avaliar lance embutido, simular cenários de contemplação, organizar prazo e parcela, e montar um plano coerente com seu objetivo.</p>
    <h2>Resumo da sua simulação</h2>
    ${summaryTable(result)}
    <p><a href="${financialConfig.email.whatsappUrl}" style="${buttonStyle()}">Conversar com especialista</a></p>
  `);
}

function buildConsultantEmail(
  lead: { name: string; phone: string; email: string },
  result: ComparisonResult
) {
  const input = result.input;
  return wrapEmail(`
    <h1>Novo Lead - Simulador Patrimonial</h1>
    <h2>Dados do lead</h2>
    <p><strong>Nome:</strong> ${lead.name}<br />
    <strong>Telefone:</strong> ${lead.phone}<br />
    <strong>E-mail:</strong> ${lead.email}</p>
    <h2>Parametros utilizados</h2>
    <p><strong>Valor do imóvel:</strong> ${formatCurrency(input.propertyValue)}<br />
    <strong>Entrada:</strong> ${formatCurrency(input.downPayment)}<br />
    <strong>Prazo do consórcio:</strong> ${input.termMonths} meses<br />
    <strong>Prazo do financiamento:</strong> ${result.financing.termMonths} meses<br />
    <strong>Contemplação estimada:</strong> ${formatMonths(input.contemplationMonth)} (${input.contemplationMonth} meses)<br />
    <strong>Aporte mensal usado em Selic/CDI e FIIs:</strong> ${formatCurrency(result.investmentMonthlyContribution)}<br />
    <strong>Lance embutido:</strong> ${input.useEmbeddedBid ? "Sim" : "Não"}<br />
    <strong>Objetivo:</strong> ${input.objective}</p>
    <h2>Resumo completo dos resultados</h2>
    ${summaryTable(result)}
  `);
}

function summaryTable(result: ComparisonResult) {
  return `
    <table style="width:100%;border-collapse:collapse;margin:20px 0;">
      <tr><td style="${cellStyle()}">Economia vs financiamento</td><td style="${cellStyle()}">${formatCurrency(result.consortium.economyVsFinancing)}</td></tr>
      <tr><td style="${cellStyle()}">Crédito total consórcio</td><td style="${cellStyle()}">${formatCurrency(result.consortium.grossCredit)}</td></tr>
      <tr><td style="${cellStyle()}">Lance embutido</td><td style="${cellStyle()}">${formatCurrency(result.consortium.embeddedBid)}</td></tr>
      <tr><td style="${cellStyle()}">Lance próprio</td><td style="${cellStyle()}">${formatCurrency(result.consortium.ownBid)}</td></tr>
      <tr><td style="${cellStyle()}">Total pago consórcio</td><td style="${cellStyle()}">${formatCurrency(result.consortium.totalPaid)}</td></tr>
      <tr><td style="${cellStyle()}">Total pago financiamento</td><td style="${cellStyle()}">${formatCurrency(result.financing.totalPaid)}</td></tr>
      <tr><td style="${cellStyle()}">Tempo via Selic</td><td style="${cellStyle()}">${formatMonths(result.selic.timeToTarget)}</td></tr>
      <tr><td style="${cellStyle()}">Tempo via FIIs</td><td style="${cellStyle()}">${formatMonths(result.fii.timeToTarget)}</td></tr>
    </table>
  `;
}

function wrapEmail(content: string) {
  return `
    <div style="font-family:Arial,sans-serif;color:#122033;line-height:1.55;max-width:680px;margin:0 auto;">
      ${content}
    </div>
  `;
}

function cellStyle() {
  return "border:1px solid #e2e8f0;padding:10px;text-align:left;";
}

function buttonStyle() {
  return "display:inline-block;background:#0b72d9;color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none;font-weight:700;";
}
