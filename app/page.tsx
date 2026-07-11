"use client";

import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Landmark,
  LineChart,
  ShieldCheck
} from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";
import { ResultsDashboard } from "@/components/dashboard/results-dashboard";
import { LeadStepForm } from "@/components/forms/lead-step-form";
import { SimulationForm } from "@/components/forms/simulation-form";
import { Button } from "@/components/ui/button";
import { calculateComparison } from "@/lib/calculations/comparison";
import type { ComparisonResult } from "@/lib/calculations/types";
import type { SimulationInput, WizardLeadInput } from "@/lib/validations";

const FIXED_CONSORTIUM_TERM_MONTHS = 220;

const benefits = [
  "Compare antes de decidir.",
  "Descubra o custo real do financiamento.",
  "Veja quanto você pode economizar.",
  "Tome uma decisão baseada em números."
];

type WizardStep = "home" | "lead" | "simulation" | "results";
type ReportStatus = "idle" | "sending" | "success" | "error";

export default function HomePage() {
  const [step, setStep] = useState<WizardStep>("home");
  const [lead, setLead] = useState<WizardLeadInput | null>(null);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [reportStatus, setReportStatus] = useState<ReportStatus>("idle");
  const cards = useMemo(
    () => [
      { icon: <Landmark className="h-5 w-5" />, title: "Consórcio" },
      { icon: <ShieldCheck className="h-5 w-5" />, title: "Financiamento" },
      { icon: <LineChart className="h-5 w-5" />, title: "Selic/CDI" },
      { icon: <BadgeCheck className="h-5 w-5" />, title: "FIIs" }
    ],
    []
  );

  function startWizard() {
    setStep("lead");
  }

  function handleLead(data: WizardLeadInput) {
    setLead(data);
    setStep("simulation");
  }

  function handleSimulation(data: SimulationInput) {
    const comparison = calculateComparison({
      ...data,
      termMonths: FIXED_CONSORTIUM_TERM_MONTHS
    });

    setResult(comparison);
    setStep("results");
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (lead) {
      setReportStatus("sending");
      fetch("/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead,
          result: comparison
        })
      })
        .then((response) => {
          setReportStatus(response.ok ? "success" : "error");
        })
        .catch(() => {
          setReportStatus("error");
        });
    }
  }

  function resetWizard() {
    setStep("home");
    setResult(null);
    setReportStatus("idle");
  }

  return (
    <main className="min-h-screen bg-[#f4f8fa]">
      <header className="bg-si-navy px-4 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setStep("home")}
            className="inline-flex"
            aria-label="Voltar para o inicio"
          >
            <Image
              src="/logo-cropped.png"
              alt="SI Soluções & Investimentos Consórcios"
              width={558}
              height={288}
              priority
              className="h-12 w-auto object-contain md:h-16"
            />
          </button>
          <Button onClick={startWizard} className="hidden sm:inline-flex">
            Simular consórcio
          </Button>
        </div>
      </header>

      {step === "home" ? (
        <section className="px-4 py-10 md:py-16">
          <div className="mx-auto grid min-h-[calc(100vh-190px)] max-w-7xl gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#8f9bc8] bg-white px-3 py-1 text-sm font-semibold text-si-blue shadow-sm">
                Soluções & Investimentos
              </div>
              <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-tight text-si-navy md:text-6xl">
                Descubra a forma mais inteligente de conquistar seu imóvel.
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
                Compare Consórcio, Financiamento, Tesouro Selic e Fundos
                Imobiliários e veja qual estratégia pode fazer mais sentido para
                o seu patrimônio.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Button onClick={startWizard}>
                  Iniciar simulação
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {benefits.map((benefit) => (
                  <div
                    key={benefit}
                    className="flex items-center gap-3 text-sm text-slate-700"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-si-green">
                      <BadgeCheck className="h-4 w-4" />
                    </span>
                    {benefit}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-soft">
              <div className="grid grid-cols-2 gap-3">
                {cards.map((card) => (
                  <div
                    key={card.title}
                    className="rounded-md border border-slate-200 p-4"
                  >
                    <div className="text-si-blue">{card.icon}</div>
                    <div className="mt-3 text-sm font-bold text-si-navy">
                      {card.title}
                    </div>
                  </div>
                ))}
              </div>
              <div className="rounded-md bg-si-sky p-4">
                <div className="text-sm font-semibold text-si-blue">
                  Jornada guiada
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Avance por telas simples: seus dados, informações da compra
                  e resultado completo com relatório em PDF.
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {step === "lead" ? (
        <WizardScreen
          title="Vamos começar?"
          description="Informe seus dados para prepararmos uma simulação mais completa e facilitar seu atendimento."
        >
          <LeadStepForm
            defaultValues={lead ?? undefined}
            onBack={() => setStep("home")}
            onSubmit={handleLead}
          />
        </WizardScreen>
      ) : null}

      {step === "simulation" ? (
        <WizardScreen
          title="Dados da simulação"
          description="Agora informe o valor do imóvel, entrada disponível e premissas do consórcio."
        >
          <SimulationForm
            onBack={() => setStep("lead")}
            onSubmit={handleSimulation}
          />
        </WizardScreen>
      ) : null}

      {step === "results" && result && lead ? (
        <section className="px-4 pb-12">
          <div className="mx-auto max-w-7xl">
            <div className="mb-5 flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-soft md:flex-row md:items-center md:justify-between">
              <div>
                <div className="text-sm font-semibold text-si-blue">
                  Resultado gerado
                </div>
                <h1 className="mt-1 text-2xl font-bold text-si-navy">
                  Comparativo patrimonial de {lead.name}
                </h1>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button variant="ghost" onClick={() => setStep("simulation")}>
                  <ArrowLeft className="h-4 w-4" />
                  Editar simulação
                </Button>
                <Button onClick={resetWizard}>Nova simulação</Button>
              </div>
            </div>
            <ResultsDashboard result={result} lead={lead} reportStatus={reportStatus} />
          </div>
        </section>
      ) : null}
    </main>
  );
}

function WizardScreen({
  title,
  description,
  children
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="px-4 py-10 md:py-14">
      <div className="mx-auto grid min-h-[calc(100vh-190px)] max-w-7xl content-center gap-5">
        <div className="max-w-3xl">
          <h1 className="text-3xl font-bold text-si-navy md:text-5xl">
            {title}
          </h1>
          <p className="mt-3 text-base leading-7 text-slate-600">
            {description}
          </p>
        </div>
        {children}
      </div>
    </section>
  );
}
