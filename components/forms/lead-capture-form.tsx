"use client";

import { Mail, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { financialConfig } from "@/lib/config";
import type { ComparisonResult } from "@/lib/calculations/types";
import type { ReportLeadInput, WizardLeadInput } from "@/lib/validations";
import { formatMonths, formatPercent, formatPhone } from "@/lib/utils";

export function LeadCaptureForm({
  result,
  lead,
  reportStatus
}: {
  result: ComparisonResult;
  lead: WizardLeadInput;
  reportStatus: "idle" | "sending" | "success" | "error";
}) {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">(
    reportStatus
  );
  const [whatsappStatus, setWhatsappStatus] = useState<"idle" | "sending">(
    "idle"
  );

  useEffect(() => {
    setStatus(reportStatus);
  }, [reportStatus]);

  async function generateReport() {
    setStatus("sending");
    const reportLead: ReportLeadInput = {
      name: lead.name,
      phone: lead.phone,
      wantsEmail: true,
      email: lead.email
    };

    try {
      const emailResponse = await fetch("/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead: {
            name: lead.name,
            phone: lead.phone,
            email: reportLead.email,
            consentAccepted: lead.consentAccepted
          },
          result
        })
      }).catch(() => null);

      setStatus(emailResponse?.ok ? "success" : "error");
    } catch {
      setStatus("error");
    }
  }

  function openWhatsappSummary() {
    setWhatsappStatus("sending");
    window.open(buildWhatsappUrl(lead, result), "_blank", "noopener,noreferrer");
    setWhatsappStatus("idle");
  }

  return (
    <div className="rounded-lg bg-si-navy p-5 text-white shadow-soft">
      <div className="grid gap-5 lg:grid-cols-[0.85fr_1.5fr] lg:items-start">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#cfd6f3]">
            <Mail className="h-4 w-4" />
            Gostou da simulação?
          </div>
          <h2 className="mt-2 text-2xl font-bold">
            Seu relatório em PDF.
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#eef3f4]">
            O relatório é enviado automaticamente para {lead.email} assim que a
            simulação é calculada.
          </p>
          <button
            type="button"
            onClick={openWhatsappSummary}
            disabled={whatsappStatus === "sending"}
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-si-navy transition hover:bg-si-sky disabled:cursor-not-allowed disabled:opacity-70"
          >
            <MessageCircle className="h-4 w-4" />
            {whatsappStatus === "sending" ? "Abrindo..." : "Enviar resumo no WhatsApp"}
          </button>
        </div>

        <div className="grid gap-4 rounded-md border border-white/15 bg-white/10 p-4">
          <div>
            <h3 className="text-base font-bold">Relatório da simulação</h3>
            <p className="mt-1 text-sm text-[#eef3f4]">
              A SI também recebe o resumo da simulação para preparar uma conversa
              consultiva.
            </p>
          </div>

          <div className="grid gap-2 rounded-md bg-white/10 p-3 text-sm text-[#eef3f4] md:grid-cols-3">
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#cfd6f3]">
                Nome
              </span>
              {lead.name}
            </div>
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#cfd6f3]">
                WhatsApp
              </span>
              {formatPhone(lead.phone)}
            </div>
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#cfd6f3]">
                E-mail
              </span>
              {lead.email || "Não informado"}
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            className="w-fit"
            onClick={generateReport}
            disabled={status === "sending"}
          >
            <Mail className="h-4 w-4" />
            {status === "sending" ? "Enviando..." : "Reenviar relatório por e-mail"}
          </Button>

          {status === "sending" ? (
            <p className="text-sm text-[#cfd6f3]">
              Enviando relatório automaticamente para o e-mail informado.
            </p>
          ) : null}
          {status === "success" ? (
            <p className="text-sm text-green-200">
              Relatório enviado por e-mail com sucesso.
            </p>
          ) : null}
          {status === "error" ? (
            <p className="text-sm text-orange-200">
              Não foi possível enviar o relatório por e-mail. Tente novamente.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function brl(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

function buildWhatsappUrl(lead: WizardLeadInput, result: ComparisonResult) {
  const message = [
    `Ola, sou ${lead.name}.`,
    "Fiz a simulação patrimonial no site da SI. Segue o resumo:",
    `Valor do imóvel: ${brl(result.input.propertyValue)}.`,
    `Consórcio: total estimado de ${brl(result.consortium.totalPaid)} e economia de ${brl(
      result.consortium.economyVsFinancing
    )} frente ao financiamento.`,
    `Financiamento: total estimado de ${brl(result.financing.totalPaid)}.`,
    `Selic/CDI: ${result.selic.timeToTarget ? `atinge o objetivo em ${formatMonths(result.selic.timeToTarget)}` : "não atingiu o objetivo no período simulado"}.`,
    `FIIs: ${result.fii.timeToTarget ? `atinge o objetivo em ${formatMonths(result.fii.timeToTarget)}` : "não atingiu o objetivo no período simulado"}.`,
    "Gostaria de conversar com um especialista."
  ].join("\n");

  try {
    const url = new URL(financialConfig.email.whatsappUrl);
    url.searchParams.set("text", message);
    return url.toString();
  } catch {
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  }
}

async function createPdfReport(lead: ReportLeadInput, result: ComparisonResult) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const coverLogo = await imageToDataUrl("/logo-cropped.png");
  const reportLogo = await imageToDataUrl("/logo-realtorio.png");
  const logoSymbol = await imageToDataUrl("/logo-symbol.png");
  const reportPhoto = await imageToDataUrl("/fotorelatorio-banner.jpg");

  const navy = [18, 22, 41] as const;
  const accent = [52, 72, 168] as const;
  const softBlue = [143, 155, 200] as const;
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
      doc.addImage(logoSymbol, "PNG", margin, pageHeight - 15, 12, 12);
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

  function paragraph(text: string, size = 10) {
    ensureSpace(18);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(size);
    doc.setTextColor(ink[0], ink[1], ink[2]);
    const lines = doc.splitTextToSize(text, pageWidth - margin * 2);
    doc.text(lines, margin, y);
    y += lines.length * (size * 0.45) + 5;
  }

  function heading(text: string) {
    ensureSpace(14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(navy[0], navy[1], navy[2]);
    doc.text(text, margin, y);
    y += 8;
  }

  function addImageBlock(
    image: string | null,
    format: "PNG" | "JPEG",
    width: number,
    height: number
  ) {
    if (!image) return;
    ensureSpace(height + 8);
    doc.addImage(image, format, margin, y, width, height);
    y += height + 8;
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

  function strategySummaryCards(
    cards: Array<{
      title: string;
      bestFor: string;
      advantage: string;
      attention: string;
      metric: string;
    }>
  ) {
    const gap = 4;
    const cardWidth = (pageWidth - margin * 2 - gap) / 2;
    const cardHeight = 36;
    ensureSpace(cardHeight * 2 + gap + 6);

    cards.forEach((card, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const x = margin + column * (cardWidth + gap);
      const cardY = y + row * (cardHeight + gap);

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(220, 226, 232);
      doc.roundedRect(x, cardY, cardWidth, cardHeight, 2, 2, "FD");

      doc.setFillColor(accent[0], accent[1], accent[2]);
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
    height = 48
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
    doc.text(brl(max), x + 2, y + 5);
    doc.text(brl(0), x + 2, y + h - 3);

    const baseline = y + h;
    const baseTop = values.map((point, index) => [pointX(index), pointY(point.base)] as [number, number]);
    const totalTop = values.map((point, index) => [pointX(index), pointY(point.base + point.extra)] as [number, number]);
    const baseArea: Array<[number, number]> = [
      [x, baseline],
      ...baseTop,
      [x + w, baseline]
    ];
    const extraArea: Array<[number, number]> = [
      ...baseTop,
      ...totalTop.slice().reverse()
    ];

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
    doc.addImage(coverLogo, "PNG", 20, 18, 82, 40);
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
    `Esta simulação compara quatro caminhos para atingir o objetivo de adquirir um imóvel de ${brl(
      result.input.propertyValue
    )}: consórcio imobiliário, financiamento bancário, investimento em Selic/CDI e investimento em fundos imobiliários. A decisão ideal não depende apenas da menor parcela; depende de prazo, previsibilidade, custo total, liquidez, disciplina de aporte e estratégia patrimonial.`
  );
  paragraph(
    "A proposta institucional da SI parte de um ponto central: consórcio não deve ser vendido como produto isolado, mas como ferramenta de planejamento. Quando bem estruturado, ele pode ajudar na alavancagem de capital, aumento de patrimônio e criação de renda futura por meio de imóveis."
  );
  const cardWidth = (pageWidth - margin * 2 - 8) / 3;
  kpi("Economia vs financiamento", brl(result.consortium.economyVsFinancing), margin, cardWidth);
  kpi("Meia parcela inicial", brl(result.consortium.firstInstallment), margin + cardWidth + 4, cardWidth);
  kpi("Total financiamento", brl(result.financing.totalPaid), margin + cardWidth * 2 + 8, cardWidth);
  y += 34;

  heading("Parametros usados");
  table([
    ["Valor do imóvel", brl(result.input.propertyValue)],
    ["Entrada disponível", brl(result.input.downPayment)],
    ["Prazo do consórcio", `${result.input.termMonths} meses`],
    ["Contemplação estimada", `${formatMonths(result.input.contemplationMonth)} (${result.input.contemplationMonth} meses)`],
    ["Aporte mensal em CDI/FIIs", `${brl(result.investmentMonthlyContribution)} (equivalente a parcela do consórcio)`],
    ["Lance embutido", result.input.useEmbeddedBid ? "Sim" : "Não"]
  ]);

  newPage("Aviso legal e referências");
  paragraph(
    "Este relatório é uma simulação educacional e informativa, elaborada com base nos dados preenchidos pelo usuário e nas premissas parametrizadas no simulador. Ele não constitui proposta comercial vinculante, promessa de contemplação, garantia de crédito, garantia de rentabilidade, recomendação individual de investimento, consultoria jurídica, fiscal ou financeira personalizada."
  );
  paragraph(
    "Os resultados podem mudar conforme administradora, grupo de consórcio, regras contratuais, assembleias, lances, reajustes, seguros, taxas, impostos, custos bancários, valor do imóvel, comportamento dos índices econômicos e condições de mercado. Antes de contratar qualquer produto, confira documentos oficiais, contrato, regulamento, CET quando aplicável e sua capacidade financeira."
  );
  table([
    ["Consórcio", "O sistema de consórcios é disciplinado pela Lei 11.795/2008 e fiscalizado pelo Banco Central do Brasil. Contemplação depende das regras do grupo, sorteio, lance e disponibilidade de caixa, conforme contrato."],
    ["Financiamento", "Operações de crédito devem observar informações de custo, encargos e Custo Efetivo Total. A simulação deste relatório não substitui proposta formal de instituição financeira."],
    ["Investimentos", "Selic/CDI e FIIs estão sujeitos a riscos, tributação, taxas e variação de mercado. Rentabilidade estimada ou passada não representa garantia de rentabilidade futura."],
    ["Referências", "Lei 11.795/2008; Banco Central do Brasil - Sistema de Consórcios e normas de crédito/CET; CVM - orientações sobre fundos, risco e adequação do investimento ao perfil do investidor."]
  ]);

  newPage("Sobre nós");
  if (reportLogo) {
    ensureSpace(48);
    doc.addImage(reportLogo, "PNG", margin, y, 86, 42);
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
  addImageBlock(reportPhoto, "JPEG", pageWidth - margin * 2, 64);
  table([
    ["Reconhecimento", "1º maior representante HS Consórcios do Brasil em 2024, dentre mais de 800 escritórios com 580 milhões em vendas."],
    ["Clientes ativos", "Mais de 3.000 clientes ativos."],
    ["Volume comercializado", "2,5 bilhões em consórcios comercializados."],
    ["Visão", "Ser a maior referência nacional em consórcio imobiliário."],
    ["Missão", "Desmistificar o consórcio e ajudar as pessoas a aumentarem seu patrimônio de forma inteligente."]
  ]);

  newPage("1. Estratégia: consórcio imobiliário");
  paragraph(
    `No consórcio você normalmente não recebe o imóvel no primeiro dia. A vantagem está em planejar a compra com menor pressão de juros, usando uma parcela inicial reduzida. Nesta simulação, a meia parcela até a contemplação é de ${brl(
      result.consortium.firstInstallment
    )}. Após a contemplação estimada em ${formatMonths(
      result.consortium.contemplationMonth
    )}, a parcela projetada passa para ${brl(
      result.consortium.postContemplationInstallment
    )}.`
  );
  paragraph(
    result.input.useEmbeddedBid
      ? `Com lance embutido, para comprar um imóvel de ${brl(
          result.consortium.netCreditForProperty
        )}, o crédito contratado precisa ser de ${brl(
          result.consortium.grossCredit
        )}. A diferença, ${brl(
          result.consortium.embeddedBid
        )}, funciona como lance dentro da própria carta. Se houver contemplação por sorteio, esse lance embutido não precisa ser usado e o cliente preserva mais crédito para negociar o imóvel.`
      : `Nesta simulação o lance embutido não foi usado. O crédito contratado acompanha o valor do imóvel, e a entrada informada atua como lance próprio para reduzir o saldo parcelado.`
  );
  if (result.consortium.ownBid > 0) {
    paragraph(
      `A entrada disponível foi considerada como lance próprio de ${brl(
        result.consortium.ownBid
      )}, abatendo o saldo parcelado. O total pago estimado no consórcio é ${brl(
        result.consortium.totalPaid
      )}, gerando economia estimada de ${brl(
        result.consortium.economyVsFinancing
      )} em relação ao financiamento.`
    );
  } else {
    paragraph(
      `Como a entrada disponível informada foi ${brl(
        result.input.downPayment
      )}, não foi considerado lance próprio nesta simulação. O total pago estimado no consórcio é ${brl(
        result.consortium.totalPaid
      )}, gerando economia estimada de ${brl(
        result.consortium.economyVsFinancing
      )} em relação ao financiamento.`
    );
  }
  table([
    ["Crédito total", brl(result.consortium.grossCredit)],
    ["Lance embutido", brl(result.consortium.embeddedBid)],
    ["Lance próprio", brl(result.consortium.ownBid)],
    ["Saldo parcelado", brl(result.consortium.installmentBalance)],
    ["Total pago", brl(result.consortium.totalPaid)]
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
    } meses. A primeira parcela estimada é ${brl(
      result.financing.firstInstallment
    )}, e a última parcela estimada é ${brl(
      result.financing.lastInstallment
    )}.`
  );
  paragraph(
    `O valor financiado é ${brl(
      result.financing.financedAmount
    )}. Ao longo do contrato, o total pago estimado chega a ${brl(
      result.financing.totalPaid
    )}, com juros e encargos projetados de ${brl(
      result.financing.interestPaid
    )}. Por isso, o financiamento pode fazer sentido quando a urgência de posse é maior que a prioridade de eficiência patrimonial.`
  );
  paragraph(
    "O principal cuidado é não olhar apenas para a parcela caber no mês. O financiamento compromete renda por muitos anos, reduz flexibilidade e pode limitar outras oportunidades de investimento."
  );
  table([
    ["Valor financiado", brl(result.financing.financedAmount)],
    ["Prazo", `${result.financing.termMonths} meses`],
    ["Primeira parcela", brl(result.financing.firstInstallment)],
    ["Última parcela", brl(result.financing.lastInstallment)],
    ["Juros e encargos", brl(result.financing.interestPaid)],
    ["Total pago", brl(result.financing.totalPaid)]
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
    [accent, [211, 107, 54]]
  );

  newPage("3. Estratégia: Selic/CDI");
  paragraph(
    result.selic.timeToTarget
      ? `A estratégia Selic/CDI prioriza liquidez, previsibilidade e segurança. Nesta comparação, o valor disponível para investir foi considerado igual a parcela do consórcio: ${brl(
          result.investmentMonthlyContribution
        )} por mês. Com esse aporte mensal, o investimento alcança o valor do imóvel em ${formatMonths(
          result.selic.timeToTarget
        )}.`
      : `A estratégia Selic/CDI prioriza liquidez, previsibilidade e segurança. Nesta comparação, o valor disponível para investir foi considerado igual a parcela do consórcio: ${brl(
          result.investmentMonthlyContribution
        )} por mês. Com esse aporte mensal, o valor do imóvel não foi atingido dentro do período simulado.`
  );
  paragraph(
    `O ponto forte desta rota é manter o dinheiro acessível durante o investimento. O ponto fraco é que, ao comprar o imóvel, o patrimônio investido deixa de estar aplicado e passa a estar concentrado no bem. O patrimônio final projetado no período é ${brl(
      result.selic.finalWealth
    )}, com total investido de ${brl(result.selic.totalInvested)}.`
  );
  paragraph(
    "Para funcionar, esta estratégia exige disciplina. O risco não é apenas financeiro, mas comportamental: interromper aportes, usar a reserva para outros objetivos ou perder poder de compra se o imóvel subir mais rápido que a rentabilidade líquida."
  );
  table([
    ["Período do investimento", formatMonths(result.selic.timeToTarget)],
    ["Valor aportado", brl(result.selic.totalInvested)],
    ["Rendimento", brl(result.selic.finalWealth - result.selic.totalInvested)],
    ["Retorno", formatPercent((result.selic.finalWealth - result.selic.totalInvested) / Math.max(result.selic.totalInvested, 1))],
    ["Patrimônio final", brl(result.selic.finalWealth)]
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
    [[52, 72, 168], [34, 184, 163]]
  );

  newPage("4. Estratégia: Fundos Imobiliários");
  paragraph(
    result.fii.timeToTarget
      ? `FIIs combinam renda potencial e valorização, mas com oscilação de mercado. Nesta comparação, o valor disponível para investir foi considerado igual a parcela do consórcio: ${brl(
          result.investmentMonthlyContribution
        )} por mês. Com esse aporte mensal, o investimento atinge o valor do imóvel em ${formatMonths(
          result.fii.timeToTarget
        )}.`
      : `FIIs combinam renda potencial e valorização, mas com oscilação de mercado. Nesta comparação, o valor disponível para investir foi considerado igual a parcela do consórcio: ${brl(
          result.investmentMonthlyContribution
        )} por mês. Com esse aporte mensal, o valor do imóvel não foi atingido dentro do período simulado.`
  );
  paragraph(
    `Foi considerado dividend yield anual de ${formatPercent(
      result.fii.dividendYieldAnnual ?? 0
    )}. O patrimônio final projetado para o investimento é ${brl(
      result.fii.finalWealth
    )}, com total investido de ${brl(result.fii.totalInvested)}.`
  );
  paragraph(
    "A vantagem dos FIIs é construir familiaridade com renda imobiliária antes de comprar o imóvel. A desvantagem é a volatilidade: cotas podem cair, dividendos podem variar e o prazo para realizar o objetivo pode mudar. Por isso, FIIs precisam entrar como parte de uma estratégia, não como promessa de retorno fixo."
  );
  table([
    ["Período do investimento", formatMonths(result.fii.timeToTarget)],
    ["Valor aportado", brl(result.fii.totalInvested)],
    ["Rendimento", brl(result.fii.finalWealth - result.fii.totalInvested)],
    ["Retorno", formatPercent((result.fii.finalWealth - result.fii.totalInvested) / Math.max(result.fii.totalInvested, 1))],
    ["Dividend yield", formatPercent(result.fii.dividendYieldAnnual ?? 0)],
    ["Patrimônio final", brl(result.fii.finalWealth)]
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
    [softBlue, [34, 184, 163]]
  );

  newPage("Comparativo das quatro estratégias");
  paragraph(
    "As quatro rotas analisadas resolvem problemas diferentes. A melhor decisão não é necessariamente a de menor parcela, nem a de maior retorno projetado: ela precisa combinar urgência para usar o imóvel, capacidade de pagamento, tolerância a risco, disciplina de investimento e objetivo patrimonial."
  );
  table([
    [
      "Consórcio",
      `Indicado para quem pode planejar a compra e quer reduzir o custo financeiro em relação ao financiamento. Nesta simulação, o total pago estimado é ${brl(
        result.consortium.totalPaid
      )}, com economia projetada de ${brl(
        result.consortium.economyVsFinancing
      )} frente ao financiamento. O ponto de atenção é a contemplação: o imóvel pode depender de sorteio ou lance.`
    ],
    [
      "Financiamento",
      `Indicado quando a prioridade é ter o imóvel imediatamente. O custo dessa velocidade é maior comprometimento de renda e juros ao longo do contrato. Nesta simulação, o total pago estimado é ${brl(
        result.financing.totalPaid
      )}, sendo ${brl(
        result.financing.interestPaid
      )} em juros e encargos.`
    ],
    [
      "Selic/CDI",
      `Indicado para quem prioriza liquidez, previsibilidade e reserva disponível enquanto investe. Considerando aporte mensal de ${brl(
        result.investmentMonthlyContribution
      )}, o investimento ${result.selic.timeToTarget ? `alcança o valor do imóvel em ${formatMonths(
        result.selic.timeToTarget
      )}` : "não alcança o valor do imóvel no período simulado"}. O ponto de atenção é manter disciplina e não consumir a reserva antes do objetivo.`
    ],
    [
      "Fundos Imobiliários",
      `Indicado para quem aceita oscilação de mercado e quer construir familiaridade com renda imobiliária antes da compra. Considerando aporte mensal de ${brl(
        result.investmentMonthlyContribution
      )}, o investimento ${result.fii.timeToTarget ? `atinge o valor do imóvel em ${formatMonths(
        result.fii.timeToTarget
      )}` : "não atinge o valor do imóvel no período simulado"}. O ponto de atenção é que cotas e dividendos podem variar.`
    ]
  ]);
  paragraph(
    "Em resumo: financiamento compra tempo, mas cobra juros; consórcio exige planejamento, mas pode reduzir o custo total; Selic/CDI preserva liquidez e previsibilidade; FIIs trazem potencial de renda imobiliária, mas com volatilidade. O papel da SI é ajudar a transformar esses números em uma estratégia viável para o seu momento."
  );
  strategySummaryCards([
    {
      title: "Consórcio",
      bestFor: "Planejar e reduzir custo",
      advantage: "Menor total pago",
      attention: "Depende de contemplação",
      metric: `Economia de ${brl(result.consortium.economyVsFinancing)}`
    },
    {
      title: "Financiamento",
      bestFor: "Comprar agora",
      advantage: "Uso imediato do imóvel",
      attention: "Juros elevados",
      metric: `Total de ${brl(result.financing.totalPaid)}`
    },
    {
      title: "Selic/CDI",
      bestFor: "Liquidez e segurança",
      advantage: "Dinheiro acessível",
      attention: "Exige disciplina",
      metric: result.selic.timeToTarget
        ? `Prazo de ${formatMonths(result.selic.timeToTarget)}`
        : "Não atingiu no período"
    },
    {
      title: "FIIs",
      bestFor: "Renda imobiliária",
      advantage: "Potencial de rendimento",
      attention: "Oscilação de mercado",
      metric: `${formatPercent(
        (result.fii.finalWealth - result.fii.totalInvested) /
          Math.max(result.fii.totalInvested, 1)
      )} de retorno`
    }
  ]);

  newPage("Planejamento financeiro e papel da SI");
  paragraph(
    "Planejamento financeiro é o processo de transformar desejo em rota. Ele organiza entrada, prazo, capacidade de pagamento, risco, liquidez e objetivo patrimonial. Sem planejamento, a decisão tende a ser tomada pela menor parcela aparente ou pela urgência do momento; com planejamento, a decisão considera custo total, flexibilidade e construção de patrimônio."
  );
  paragraph(
    "A SI Consórcios pode ajudar avaliando o crédito ideal, combinando cotas quando fizer sentido, simulando cenários de sorteio e lance, explicando regras do grupo, acompanhando a estratégia de contemplação e conectando a compra do imóvel a um plano maior de patrimônio e renda."
  );
  paragraph(
    "Assim como na proposta institucional, os próximos passos passam por definir o crédito, validar documentação, renda, objetivo e capacidade de pagamento. A partir disso, a SI pode montar uma proposta personalizada e acompanhar a decisão com clareza."
  );
  heading("Próximos passos sugeridos");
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
    doc.addImage(coverLogo, "PNG", 20, 22, 82, 40);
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
  const dataUri = doc.output("datauristring");
  const content = dataUri.split(",")[1] ?? "";

  return { filename, content };
}

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function imageToDataUrl(src: string) {
  try {
    const response = await fetch(src);
    const blob = await response.blob();

    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}
