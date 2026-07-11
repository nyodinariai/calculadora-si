import { NextResponse } from "next/server";
import { Resend } from "resend";
import { jsPDF } from "jspdf";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { ComparisonResult } from "@/lib/calculations/types";
import { financialConfig } from "@/lib/config";
import { formatCurrency, formatMonths, formatPercent } from "@/lib/utils";
import { leadSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const lead = leadSchema.safeParse(body?.lead);

  if (!lead.success || !body?.result) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const result = body.result as ComparisonResult;
  const pdfAttachment = await createPdfAttachment(lead.data, result);
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.error("[send-report] RESEND_API_KEY ausente");
    return NextResponse.json(
      { error: "RESEND_API_KEY ausente no ambiente da Vercel" },
      { status: 500 }
    );
  }

  const resend = new Resend(apiKey);
  const from = normalizeEmailFrom(process.env.EMAIL_FROM);
  const consultantEmail = process.env.SI_CONSULTANT_EMAIL;

  if (!from || !consultantEmail) {
    return NextResponse.json(
      { error: "Variáveis EMAIL_FROM e SI_CONSULTANT_EMAIL são obrigatórias" },
      { status: 500 }
    );
  }

  console.info("[send-report] Iniciando envio pelo Resend", {
    leadEmail: maskEmail(lead.data.email),
    consultantEmail: maskEmail(consultantEmail),
    attachmentFilename: pdfAttachment.filename,
    attachmentSize: pdfAttachment.content.length
  });

  const [clientEmailResult, consultantEmailResult] = await Promise.all([
    resend.emails.send({
      from,
      to: lead.data.email,
      subject: "Seu comparativo patrimonial está pronto.",
      html: buildClientEmail(result),
      attachments: [
        {
          filename: pdfAttachment.filename,
          content: pdfAttachment.content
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

  const clientError = getResendError(clientEmailResult);
  const consultantError = getResendError(consultantEmailResult);

  if (clientError || consultantError) {
    console.error("[send-report] Resend retornou erro", {
      clientError,
      consultantError
    });

    return NextResponse.json(
      {
        error: "Resend recusou o envio",
        clientError,
        consultantError
      },
      { status: 502 }
    );
  }

  console.info("[send-report] E-mails aceitos pelo Resend", {
    clientEmailId: getResendId(clientEmailResult),
    consultantEmailId: getResendId(consultantEmailResult)
  });

  return NextResponse.json({
    ok: true,
    clientEmailId: getResendId(clientEmailResult),
    consultantEmailId: getResendId(consultantEmailResult)
  });
}

async function createPdfAttachment(
  lead: { name: string; phone: string; email: string },
  result: ComparisonResult
) {
  const doc = new jsPDF();
  const coverLogo = assetToDataUrl("logo-cropped.png");
  const reportLogo = assetToDataUrl("logo-realtorio.png");
  const logoSymbol = assetToDataUrl("logo-symbol.png");
  const reportPhoto = assetToDataUrl("fotorelatorio-banner.jpg");

  const navy = [18, 22, 41] as const;
  const accent = [52, 72, 168] as const;
  const softBlue = [143, 155, 200] as const;
  const teal = [34, 184, 163] as const;
  const orange = [211, 107, 54] as const;
  const ink = [20, 32, 51] as const;
  const muted = [82, 97, 116] as const;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  let y = 22;

  function footer() {
    doc.setDrawColor(accent[0], accent[1], accent[2]);
    doc.line(margin, pageHeight - 16, pageWidth - margin, pageHeight - 16);
    if (logoSymbol) {
      doc.addImage(logoSymbol.data, logoSymbol.format, margin, pageHeight - 15, 12, 12);
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(muted[0], muted[1], muted[2]);
    doc.text("Planejamento patrimonial com consórcio imobiliário", margin + 18, pageHeight - 10);
    doc.text(String(doc.getNumberOfPages()), pageWidth - margin, pageHeight - 10, { align: "right" });
  }

  function newPage(title: string) {
    footer();
    doc.addPage();
    y = 22;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(navy[0], navy[1], navy[2]);
    doc.text(title, margin, y);
    doc.setDrawColor(accent[0], accent[1], accent[2]);
    doc.line(margin, y + 4, pageWidth - margin, y + 4);
    y += 14;
  }

  function ensureSpace(height = 24) {
    if (y + height > pageHeight - 24) {
      newPage("Continuidade do relatório");
    }
  }

  function heading(text: string) {
    ensureSpace(14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(navy[0], navy[1], navy[2]);
    doc.text(text, margin, y);
    y += 8;
  }

  function paragraph(text: string, size = 10) {
    ensureSpace(18);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(size);
    doc.setTextColor(ink[0], ink[1], ink[2]);
    const lines = doc.splitTextToSize(text, pageWidth - margin * 2);
    doc.text(lines, margin, y);
    y += lines.length * (size * 0.45) + 5;
  }

  function table(rows: Array<[string, string]>) {
    rows.forEach(([label, value]) => {
      const valueLines = doc.splitTextToSize(value, pageWidth - margin * 2 - 72);
      const rowHeight = Math.max(9, valueLines.length * 5 + 4);
      ensureSpace(rowHeight + 2);
      doc.setFillColor(238, 243, 244);
      doc.rect(margin, y - 5, 64, rowHeight, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(navy[0], navy[1], navy[2]);
      doc.text(label, margin + 2, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(ink[0], ink[1], ink[2]);
      doc.text(valueLines, margin + 70, y);
      y += rowHeight + 1;
    });
    y += 4;
  }

  function kpi(label: string, value: string, x: number, width: number) {
    doc.setFillColor(navy[0], navy[1], navy[2]);
    doc.roundedRect(x, y, width, 24, 2, 2, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(238, 243, 244);
    doc.text(label, x + 4, y + 8);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.text(value, x + 4, y + 17);
  }

  function strategyCards(
    cards: Array<{
      title: string;
      bestFor: string;
      advantage: string;
      attention: string;
      metric: string;
      color: readonly [number, number, number];
    }>
  ) {
    const gap = 4;
    const cardWidth = (pageWidth - margin * 2 - gap) / 2;
    const cardHeight = 38;
    ensureSpace(cardHeight * 2 + gap + 6);

    cards.forEach((card, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const x = margin + column * (cardWidth + gap);
      const cardY = y + row * (cardHeight + gap);

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(220, 226, 232);
      doc.roundedRect(x, cardY, cardWidth, cardHeight, 2, 2, "FD");
      doc.setFillColor(card.color[0], card.color[1], card.color[2]);
      doc.rect(x, cardY, 3, cardHeight, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(navy[0], navy[1], navy[2]);
      doc.text(card.title, x + 6, cardY + 7);

      const lines = [
        ["Melhor para", card.bestFor],
        ["Vantagem", card.advantage],
        ["Atenção", card.attention],
        ["Número-chave", card.metric]
      ] as const;

      let lineY = cardY + 14;
      lines.forEach(([label, value]) => {
        const valueLines = doc.splitTextToSize(value, cardWidth - 31);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.3);
        doc.setTextColor(muted[0], muted[1], muted[2]);
        doc.text(`${label}:`, x + 6, lineY);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(ink[0], ink[1], ink[2]);
        doc.text(valueLines, x + 29, lineY);
        lineY += Math.max(4.2, valueLines.length * 3.6);
      });
    });

    y += cardHeight * 2 + gap + 6;
  }

  type AreaPoint = {
    base: number;
    extra: number;
  };

  function stackedAreaChart(
    title: string,
    series: AreaPoint[],
    labels: [string, string],
    colors: [readonly [number, number, number], readonly [number, number, number]],
    height = 46
  ) {
    const values = series.filter((point) => point.base + point.extra > 0);
    if (values.length < 2) return;

    ensureSpace(height + 30);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(navy[0], navy[1], navy[2]);
    doc.text(title, margin, y);
    y += 8;

    const x = margin;
    const w = pageWidth - margin * 2;
    const h = height;
    const max = Math.max(...values.map((point) => point.base + point.extra));
    const range = Math.max(max, 1);

    function pointX(index: number) {
      return x + (index / (values.length - 1)) * w;
    }

    function pointY(value: number) {
      return y + h - (value / range) * h;
    }

    function fillArea(points: Array<[number, number]>, color: readonly [number, number, number]) {
      if (points.length < 3) return;
      const [startX, startY] = points[0];
      const relative = points.slice(1).map(([px, py], index) => {
        const [previousX, previousY] = points[index];
        return [px - previousX, py - previousY];
      });
      doc.setFillColor(color[0], color[1], color[2]);
      doc.lines(relative, startX, startY, [1, 1], "F", true);
    }

    doc.setDrawColor(220, 226, 232);
    doc.rect(x, y, w, h);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(muted[0], muted[1], muted[2]);
    doc.text(formatCurrency(max), x + 2, y + 5);
    doc.text(formatCurrency(0), x + 2, y + h - 3);

    const baseline = y + h;
    const baseTop = values.map((point, index) => [pointX(index), pointY(point.base)] as [number, number]);
    const totalTop = values.map((point, index) => [pointX(index), pointY(point.base + point.extra)] as [number, number]);
    const baseArea: Array<[number, number]> = [[x, baseline], ...baseTop, [x + w, baseline]];
    const extraArea: Array<[number, number]> = [...baseTop, ...totalTop.slice().reverse()];

    fillArea(baseArea, colors[0]);
    fillArea(extraArea, colors[1]);

    doc.setDrawColor(colors[0][0], colors[0][1], colors[0][2]);
    doc.setLineWidth(0.6);
    baseTop.forEach(([x2, y2], index) => {
      if (index === 0) return;
      const [x1, y1] = baseTop[index - 1];
      doc.line(x1, y1, x2, y2);
    });
    doc.setDrawColor(colors[1][0], colors[1][1], colors[1][2]);
    totalTop.forEach(([x2, y2], index) => {
      if (index === 0) return;
      const [x1, y1] = totalTop[index - 1];
      doc.line(x1, y1, x2, y2);
    });
    doc.setLineWidth(0.2);

    y += h + 7;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(ink[0], ink[1], ink[2]);
    doc.setFillColor(colors[0][0], colors[0][1], colors[0][2]);
    doc.rect(x, y - 4, 4, 4, "F");
    doc.text(labels[0], x + 7, y);
    doc.setFillColor(colors[1][0], colors[1][1], colors[1][2]);
    doc.rect(x + 70, y - 4, 4, 4, "F");
    doc.text(labels[1], x + 77, y);
    y += 10;
  }

  doc.setFillColor(navy[0], navy[1], navy[2]);
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  doc.setFillColor(accent[0], accent[1], accent[2]);
  doc.rect(0, 0, 9, pageHeight, "F");
  if (coverLogo) {
    doc.addImage(coverLogo.data, coverLogo.format, 20, 18, 82, 40);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.setTextColor(255, 255, 255);
  doc.text("Relatório", 20, 84);
  doc.text("Patrimonial", 20, 97);
  doc.setFontSize(12);
  doc.setTextColor(143, 155, 200);
  doc.text("Soluções & Investimentos Consórcios", 20, 112);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(238, 243, 244);
  doc.text(`Preparado para ${lead.name}`, 20, 134);
  doc.text("Comparativo entre consórcio, financiamento, Selic/CDI e FIIs.", 20, 160);
  doc.setFontSize(9);
  doc.text("Material educativo para apoiar decisão de compra, construção ou investimento imobiliário.", 20, pageHeight - 28);

  doc.addPage();
  y = 22;
  heading("Índice");
  paragraph(
    "Este relatório foi organizado para ajudar você a entender o diagnóstico, comparar as alternativas e definir os próximos passos com mais clareza."
  );
  table([
    ["01", "Resumo executivo e parâmetros usados"],
    ["02", "Aviso legal e referências da simulação"],
    ["03", "Sobre a Soluções & Investimentos"],
    ["04", "Estratégia: consórcio imobiliário"],
    ["05", "Estratégia: financiamento imobiliário"],
    ["06", "Estratégia: Selic/CDI"],
    ["07", "Estratégia: Fundos Imobiliários"],
    ["08", "Comparativo das quatro estratégias"],
    ["09", "Planejamento financeiro, papel da SI e próximos passos"]
  ]);

  newPage("Resumo executivo");
  paragraph(
    `Esta simulação compara quatro caminhos para atingir o objetivo de adquirir um imóvel de ${formatCurrency(
      result.input.propertyValue
    )}: consórcio imobiliário, financiamento bancário, investimento em Selic/CDI e investimento em fundos imobiliários. A decisão ideal não depende apenas da menor parcela; depende de prazo, previsibilidade, custo total, liquidez, disciplina de aporte e estratégia patrimonial.`
  );
  paragraph(
    "A proposta institucional da SI parte de um ponto central: consórcio não deve ser vendido como produto isolado, mas como ferramenta de planejamento. Quando bem estruturado, ele pode ajudar na alavancagem de capital, aumento de patrimônio e criação de renda futura por meio de imóveis."
  );
  const cardWidth = (pageWidth - margin * 2 - 8) / 3;
  kpi("Economia vs financiamento", formatCurrency(result.consortium.economyVsFinancing), margin, cardWidth);
  kpi("Meia parcela inicial", formatCurrency(result.consortium.firstInstallment), margin + cardWidth + 4, cardWidth);
  kpi("Total financiamento", formatCurrency(result.financing.totalPaid), margin + cardWidth * 2 + 8, cardWidth);
  y += 34;

  heading("Parâmetros usados");
  table([
    ["Valor do imóvel", formatCurrency(result.input.propertyValue)],
    ["Entrada disponível", formatCurrency(result.input.downPayment)],
    ["Prazo do consórcio", `${result.input.termMonths} meses`],
    ["Contemplação estimada", `${formatMonths(result.input.contemplationMonth)} (${result.input.contemplationMonth} meses)`],
    ["Aporte mensal em CDI/FIIs", `${formatCurrency(result.investmentMonthlyContribution)} (equivalente à parcela do consórcio)`],
    ["Lance embutido", result.input.useEmbeddedBid ? "Sim" : "Não"]
  ]);

  newPage("Aviso legal e referências");
  paragraph(
    "Este relatório é uma simulação educacional e informativa, elaborada com base nos dados preenchidos pelo usuário e nas premissas parametrizadas no simulador. Ele não constitui proposta comercial vinculante, promessa de contemplação, garantia de crédito, garantia de rentabilidade, recomendação individual de investimento, consultoria jurídica, fiscal ou financeira personalizada."
  );
  paragraph(
    "Os resultados podem mudar conforme administradora, grupo de consórcio, regras contratuais, assembleias, lances, reajustes, seguros, taxas, impostos, custos bancários, valor do imóvel, comportamento dos índices econômicos e condições de mercado."
  );
  table([
    ["Consórcio", "O sistema de consórcios é disciplinado pela Lei 11.795/2008 e fiscalizado pelo Banco Central do Brasil. Contemplação depende das regras do grupo, sorteio, lance e disponibilidade de caixa, conforme contrato."],
    ["Financiamento", "Operações de crédito devem observar informações de custo, encargos e Custo Efetivo Total. A simulação deste relatório não substitui proposta formal de instituição financeira."],
    ["Investimentos", "Selic/CDI e FIIs estão sujeitos a riscos, tributação, taxas e variação de mercado. Rentabilidade estimada ou passada não representa garantia de rentabilidade futura."]
  ]);

  newPage("Sobre nós");
  if (reportLogo) {
    doc.addImage(reportLogo.data, reportLogo.format, margin, y, 86, 42);
    y += 50;
  }
  paragraph(
    "Somos um escritório de Consórcio sediado em Maringá-PR que representa as melhores marcas de Consórcio do Brasil há 15 anos."
  );
  paragraph(
    "Temos várias opções de investimentos: alavancagem de capital, aumento de patrimônio e planejamento de renda passiva através de aluguéis."
  );
  paragraph(
    "O foco da Soluções Investimentos é criar alternativas junto ao cliente, desenvolvendo um plano de investimento para realizar seus objetivos."
  );
  if (reportPhoto) {
    ensureSpace(72);
    doc.addImage(reportPhoto.data, reportPhoto.format, margin, y, pageWidth - margin * 2, 64);
    y += 72;
  }
  table([
    ["Reconhecimento", "1º maior representante HS Consórcios do Brasil em 2024, dentre mais de 800 escritórios com 580 milhões em vendas."],
    ["Clientes ativos", "Mais de 3.000 clientes ativos."],
    ["Volume comercializado", "2,5 bilhões em consórcios comercializados."],
    ["Visão", "Ser a maior referência nacional em consórcio imobiliário."],
    ["Missão", "Desmistificar o consórcio e ajudar as pessoas a aumentarem seu patrimônio de forma inteligente."]
  ]);

  newPage("1. Estratégia: consórcio imobiliário");
  paragraph(
    `No consórcio você normalmente não recebe o imóvel no primeiro dia. A vantagem está em planejar a compra com menor pressão de juros, usando uma parcela inicial reduzida. Nesta simulação, a meia parcela até a contemplação é de ${formatCurrency(
      result.consortium.firstInstallment
    )}. Após a contemplação estimada em ${formatMonths(
      result.consortium.contemplationMonth
    )}, a parcela projetada passa para ${formatCurrency(result.consortium.postContemplationInstallment)}.`
  );
  paragraph(
    result.input.useEmbeddedBid
      ? `Com lance embutido, para comprar um imóvel de ${formatCurrency(
          result.consortium.netCreditForProperty
        )}, o crédito contratado precisa ser de ${formatCurrency(result.consortium.grossCredit)}. A diferença, ${formatCurrency(
          result.consortium.embeddedBid
        )}, funciona como lance dentro da própria carta.`
      : "Nesta simulação o lance embutido não foi usado. O crédito contratado acompanha o valor do imóvel, e a entrada informada atua como lance próprio para reduzir o saldo parcelado."
  );
  table([
    ["Crédito total", formatCurrency(result.consortium.grossCredit)],
    ["Lance embutido", formatCurrency(result.consortium.embeddedBid)],
    ["Lance próprio", formatCurrency(result.consortium.ownBid)],
    ["Saldo parcelado", formatCurrency(result.consortium.installmentBalance)],
    ["Total pago", formatCurrency(result.consortium.totalPaid)]
  ]);
  stackedAreaChart(
    "Evolução do consórcio",
    result.consortium.monthlySeries.map((total, index) => {
      const principal =
        result.consortium.ownBid +
        result.consortium.installmentBalance *
          Math.min((index + 1) / result.input.termMonths, 1);
      return {
        base: Math.max(0, Math.min(principal, total)),
        extra: Math.max(total - principal, 0)
      };
    }),
    ["Crédito/lance pago", "Taxas e correções"],
    [accent, softBlue]
  );

  newPage("2. Estratégia: financiamento imobiliário");
  paragraph(
    `O financiamento permite comprar o imóvel imediatamente, mas troca velocidade por custo financeiro. Nesta simulação foi usado prazo padrão de ${
      result.financing.termMonths
    } meses. A primeira parcela estimada é ${formatCurrency(
      result.financing.firstInstallment
    )}, e a última parcela estimada é ${formatCurrency(result.financing.lastInstallment)}.`
  );
  paragraph(
    `O valor financiado é ${formatCurrency(result.financing.financedAmount)}. Ao longo do contrato, o total pago estimado chega a ${formatCurrency(
      result.financing.totalPaid
    )}, com juros e encargos projetados de ${formatCurrency(result.financing.interestPaid)}.`
  );
  table([
    ["Valor financiado", formatCurrency(result.financing.financedAmount)],
    ["Prazo", `${result.financing.termMonths} meses`],
    ["Primeira parcela", formatCurrency(result.financing.firstInstallment)],
    ["Última parcela", formatCurrency(result.financing.lastInstallment)],
    ["Juros e encargos", formatCurrency(result.financing.interestPaid)],
    ["Total pago", formatCurrency(result.financing.totalPaid)]
  ]);
  stackedAreaChart(
    "Evolução do financiamento",
    result.financing.monthlySeries.map((total, index) => {
      const principal =
        result.input.downPayment +
        result.financing.financedAmount *
          Math.min((index + 1) / result.financing.termMonths, 1);
      return {
        base: Math.max(0, Math.min(principal, total)),
        extra: Math.max(total - principal, 0)
      };
    }),
    ["Imóvel/amortização", "Juros e encargos"],
    [accent, orange]
  );

  newPage("3. Estratégia: Selic/CDI");
  paragraph(
    result.selic.timeToTarget
      ? `A estratégia Selic/CDI prioriza liquidez, previsibilidade e segurança. Considerando aporte mensal de ${formatCurrency(
          result.investmentMonthlyContribution
        )}, o investimento alcança o valor do imóvel em ${formatMonths(result.selic.timeToTarget)}.`
      : `A estratégia Selic/CDI prioriza liquidez, previsibilidade e segurança. Considerando aporte mensal de ${formatCurrency(
          result.investmentMonthlyContribution
        )}, o valor do imóvel não foi atingido dentro do período simulado.`
  );
  table([
    ["Período do investimento", formatMonths(result.selic.timeToTarget)],
    ["Valor aportado", formatCurrency(result.selic.totalInvested)],
    ["Rendimento", formatCurrency(result.selic.finalWealth - result.selic.totalInvested)],
    ["Retorno", formatPercent((result.selic.finalWealth - result.selic.totalInvested) / Math.max(result.selic.totalInvested, 1))],
    ["Patrimônio final", formatCurrency(result.selic.finalWealth)]
  ]);
  stackedAreaChart(
    "Evolução do investimento em Selic/CDI",
    result.selic.monthlySeries
      .map((wealth, index) => {
        if (wealth == null) return null;
        const invested = result.input.downPayment + result.investmentMonthlyContribution * (index + 1);
        return {
          base: Math.max(0, Math.min(invested, wealth)),
          extra: Math.max(wealth - invested, 0)
        };
      })
      .filter((point): point is { base: number; extra: number } => point != null),
    ["Valor aportado", "Rendimento"],
    [accent, teal]
  );

  newPage("4. Estratégia: Fundos Imobiliários");
  paragraph(
    result.fii.timeToTarget
      ? `FIIs combinam renda potencial e valorização, mas com oscilação de mercado. Considerando aporte mensal de ${formatCurrency(
          result.investmentMonthlyContribution
        )}, o investimento atinge o valor do imóvel em ${formatMonths(result.fii.timeToTarget)}.`
      : `FIIs combinam renda potencial e valorização, mas com oscilação de mercado. Considerando aporte mensal de ${formatCurrency(
          result.investmentMonthlyContribution
        )}, o valor do imóvel não foi atingido dentro do período simulado.`
  );
  table([
    ["Período do investimento", formatMonths(result.fii.timeToTarget)],
    ["Valor aportado", formatCurrency(result.fii.totalInvested)],
    ["Rendimento", formatCurrency(result.fii.finalWealth - result.fii.totalInvested)],
    ["Retorno", formatPercent((result.fii.finalWealth - result.fii.totalInvested) / Math.max(result.fii.totalInvested, 1))],
    ["Dividend yield", formatPercent(result.fii.dividendYieldAnnual ?? 0)],
    ["Patrimônio final", formatCurrency(result.fii.finalWealth)]
  ]);
  stackedAreaChart(
    "Evolução do investimento em FIIs",
    result.fii.monthlySeries
      .map((wealth, index) => {
        if (wealth == null) return null;
        const invested = result.input.downPayment + result.investmentMonthlyContribution * (index + 1);
        return {
          base: Math.max(0, Math.min(invested, wealth)),
          extra: Math.max(wealth - invested, 0)
        };
      })
      .filter((point): point is { base: number; extra: number } => point != null),
    ["Valor aportado", "Rendimento"],
    [softBlue, teal]
  );

  newPage("Comparativo das quatro estratégias");
  paragraph(
    "As quatro rotas analisadas resolvem problemas diferentes. A melhor decisão não é necessariamente a de menor parcela, nem a de maior retorno projetado: ela precisa combinar urgência para usar o imóvel, capacidade de pagamento, tolerância a risco, disciplina de investimento e objetivo patrimonial."
  );
  strategyCards([
    {
      title: "Consórcio",
      bestFor: "Planejar e reduzir custo",
      advantage: "Menor total pago",
      attention: "Depende de contemplação",
      metric: `Economia de ${formatCurrency(result.consortium.economyVsFinancing)}`,
      color: accent
    },
    {
      title: "Financiamento",
      bestFor: "Comprar agora",
      advantage: "Uso imediato do imóvel",
      attention: "Juros elevados",
      metric: `Total de ${formatCurrency(result.financing.totalPaid)}`,
      color: orange
    },
    {
      title: "Selic/CDI",
      bestFor: "Liquidez e segurança",
      advantage: "Dinheiro acessível",
      attention: "Exige disciplina",
      metric: result.selic.timeToTarget
        ? `Prazo de ${formatMonths(result.selic.timeToTarget)}`
        : "Não atingiu no período",
      color: teal
    },
    {
      title: "FIIs",
      bestFor: "Renda imobiliária",
      advantage: "Potencial de rendimento",
      attention: "Oscilação de mercado",
      metric: `${formatPercent(
        (result.fii.finalWealth - result.fii.totalInvested) /
          Math.max(result.fii.totalInvested, 1)
      )} de retorno`,
      color: softBlue
    }
  ]);

  newPage("Planejamento financeiro e papel da SI");
  paragraph(
    "Planejamento financeiro é o processo de transformar desejo em rota. Ele organiza entrada, prazo, capacidade de pagamento, risco, liquidez e objetivo patrimonial."
  );
  paragraph(
    "A SI Consórcios pode ajudar avaliando o crédito ideal, combinando cotas quando fizer sentido, simulando cenários de sorteio e lance, explicando regras do grupo, acompanhando a estratégia de contemplação e conectando a compra do imóvel a um plano maior de patrimônio e renda."
  );
  table([
    ["1", "Validar objetivo: comprar, construir, investir ou trocar imóvel"],
    ["2", "Definir crédito ideal e necessidade de lance embutido"],
    ["3", "Checar capacidade de pagamento e reserva de segurança"],
    ["4", "Comparar contemplação por sorteio, lance fixo e fidelidade"],
    ["5", "Conversar com um especialista da SI para estruturar a proposta"]
  ]);

  footer();
  doc.addPage();
  doc.setFillColor(navy[0], navy[1], navy[2]);
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  doc.setFillColor(accent[0], accent[1], accent[2]);
  doc.rect(0, 0, 9, pageHeight, "F");
  if (coverLogo) {
    doc.addImage(coverLogo.data, coverLogo.format, 20, 22, 82, 40);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(25);
  doc.setTextColor(255, 255, 255);
  doc.text("Vamos estruturar", 20, 100);
  doc.text("o seu plano?", 20, 113);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(238, 243, 244);
  doc.text(
    doc.splitTextToSize(
      "A simulação mostra caminhos. A próxima etapa é transformar os números em uma proposta personalizada para o seu objetivo, prazo e capacidade de pagamento.",
      pageWidth - 40
    ),
    20,
    132
  );
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(143, 155, 200);
  doc.text("Soluções & Investimentos Consórcios", 20, 170);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(238, 243, 244);
  doc.text("Planejamento patrimonial com consórcio imobiliário", 20, pageHeight - 28);

  const filename = `relatorio-patrimonial-${slugify(lead.name)}.pdf`;
  const content = doc.output("datauristring").split(",")[1] ?? "";

  return { filename, content };
}

function assetToDataUrl(filename: string) {
  const filePath = path.join(process.cwd(), "public", filename);

  if (!existsSync(filePath)) {
    return null;
  }

  const extension = path.extname(filename).toLowerCase();
  const mime = extension === ".jpg" || extension === ".jpeg" ? "image/jpeg" : "image/png";
  const format = extension === ".jpg" || extension === ".jpeg" ? "JPEG" : "PNG";
  const data = readFileSync(filePath).toString("base64");

  return {
    data: `data:${mime};base64,${data}`,
    format: format as "JPEG" | "PNG"
  };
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
    <h2>Parâmetros utilizados</h2>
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

function getResendError(result: unknown) {
  if (!result || typeof result !== "object" || !("error" in result)) {
    return null;
  }

  const error = (result as { error?: unknown }).error;

  if (!error) {
    return null;
  }

  if (typeof error === "string") {
    return error;
  }

  if (typeof error === "object" && "message" in error) {
    return String((error as { message?: unknown }).message);
  }

  return "Erro desconhecido do Resend";
}

function getResendId(result: unknown) {
  if (!result || typeof result !== "object" || !("data" in result)) {
    return null;
  }

  const data = (result as { data?: unknown }).data;

  if (!data || typeof data !== "object" || !("id" in data)) {
    return null;
  }

  return String((data as { id?: unknown }).id ?? "");
}

function maskEmail(email: string) {
  const [name, domain] = email.split("@");

  if (!name || !domain) {
    return "***";
  }

  return `${name.slice(0, 2)}***@${domain}`;
}

function normalizeEmailFrom(value?: string) {
  return value?.trim().replace(/^["']|["']$/g, "");
}

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
