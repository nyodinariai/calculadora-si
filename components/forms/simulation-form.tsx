"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Calculator, Target } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { calculateConsortium } from "@/lib/calculations/consortium";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { simulationSchema, type SimulationInput } from "@/lib/validations";

const FIXED_CONSORTIUM_TERM_MONTHS = 220;

const defaults: SimulationInput = {
  propertyValue: 0,
  downPayment: 0,
  termMonths: FIXED_CONSORTIUM_TERM_MONTHS,
  contemplationMonth: 36,
  monthlyInvestment: 0,
  useEmbeddedBid: true,
  objective: "comprar"
};

type Props = {
  onBack?: () => void;
  onSubmit: (data: SimulationInput) => void;
};

export function SimulationForm({ onBack, onSubmit }: Props) {
  const [propertyValueText, setPropertyValueText] = useState("");
  const [downPaymentText, setDownPaymentText] = useState("");
  const [hasDownPayment, setHasDownPayment] = useState(false);
  const [contemplationYears, setContemplationYears] = useState("3");
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<SimulationInput>({
    resolver: zodResolver(simulationSchema),
    defaultValues: defaults
  });
  const watchedValues = watch();
  const consortiumPreview = useMemo(() => {
    const parsed = simulationSchema.safeParse(watchedValues);
    return parsed.success ? calculateConsortium(parsed.data) : null;
  }, [watchedValues]);

  function handleCurrencyChange(
    value: string,
    setter: (value: string) => void,
    field: "propertyValue" | "downPayment"
  ) {
    const numericValue = parseCurrencyInput(value);
    setter(formatCurrencyInput(numericValue));
    setValue(field, numericValue, { shouldDirty: true, shouldValidate: true });
  }

  function handleDownPaymentToggle(checked: boolean) {
    setHasDownPayment(checked);
    if (!checked) {
      setDownPaymentText("");
      setValue("downPayment", 0, { shouldDirty: true, shouldValidate: true });
    }
  }

  function handleContemplationYearsChange(value: string) {
    const years = value.replace(/\D/g, "").slice(0, 2);
    setContemplationYears(years);
    setValue("contemplationMonth", Number(years) * 12, {
      shouldDirty: true,
      shouldValidate: true
    });
  }

  return (
    <form
      id="simulador"
      onSubmit={handleSubmit(onSubmit)}
      className="grid gap-5 rounded-lg border border-slate-200 bg-white p-5 shadow-soft md:grid-cols-2"
    >
      <input type="hidden" {...register("propertyValue")} />
      <input type="hidden" {...register("downPayment")} />
      <input type="hidden" {...register("termMonths")} />
      <input type="hidden" {...register("contemplationMonth")} />

      <div className="flex flex-col gap-3 md:col-span-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-si-blue">
            <Calculator className="h-4 w-4" />
            Simulação patrimonial
          </div>
          <h2 className="mt-2 text-2xl font-bold text-si-navy">
            Informe seus dados de compra
          </h2>
        </div>
        {onBack ? (
          <Button type="button" variant="ghost" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        ) : null}
      </div>

      <Field label="Valor do imóvel" error={errors.propertyValue?.message}>
        <Input
          inputMode="numeric"
          placeholder="R$ 500.000"
          value={propertyValueText}
          onChange={(event) =>
            handleCurrencyChange(event.target.value, setPropertyValueText, "propertyValue")
          }
        />
      </Field>

      <Field
        label="Em quantos anos você pretende adquirir seu imóvel?"
        error={errors.contemplationMonth?.message}
      >
        <Input
          inputMode="numeric"
          min={1}
          max={18}
          value={contemplationYears}
          onChange={(event) => handleContemplationYearsChange(event.target.value)}
        />
      </Field>

      <div className="grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-4 md:col-span-2">
        <label className="flex items-start gap-3 text-sm font-semibold text-si-navy">
          <Checkbox
            checked={hasDownPayment}
            onCheckedChange={(checked) => handleDownPaymentToggle(checked === true)}
            className="mt-1 border-slate-300 data-[state=checked]:border-si-blue data-[state=checked]:bg-si-blue data-[state=checked]:text-white"
          />
          Pretende dar alguma entrada?
        </label>
        {hasDownPayment ? (
          <Field label="Valor da entrada" error={errors.downPayment?.message}>
            <Input
              inputMode="numeric"
              placeholder="R$ 100.000"
              value={downPaymentText}
              onChange={(event) =>
                handleCurrencyChange(event.target.value, setDownPaymentText, "downPayment")
              }
            />
          </Field>
        ) : null }
      </div>

      <div className="md:col-span-2">
        <Field label="Objetivo" error={errors.objective?.message}>
          <RadioGroup>
            <RadioGroupItem
              value="comprar"
              label="Comprar"
              description="Comprar um imóvel para uso próprio."
              {...register("objective")}
            />
            <RadioGroupItem
              value="investir"
              label="Investir"
              description="Usar o imóvel como estratégia patrimonial."
              {...register("objective")}
            />
            <RadioGroupItem
              value="construir"
              label="Construir"
              description="Planejar construção em terreno próprio."
              {...register("objective")}
            />
            <RadioGroupItem
              value="trocar"
              label="Trocar imóvel"
              description="Substituir o imóvel atual por outro."
              {...register("objective")}
            />
          </RadioGroup>
        </Field>
      </div>

      <div className="grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-4 md:col-span-2 md:grid-cols-[minmax(220px,0.7fr)_1fr] md:items-start">
        <label className="flex items-start gap-3 text-sm font-semibold text-si-navy">
          <Checkbox
            checked={watchedValues.useEmbeddedBid}
            onCheckedChange={(checked) =>
              setValue("useEmbeddedBid", checked === true, {
                shouldDirty: true,
                shouldValidate: true
              })
            }
            className="mt-1 border-slate-300 data-[state=checked]:border-si-blue data-[state=checked]:bg-si-blue data-[state=checked]:text-white"
          />
          Usar lance embutido de 30%
        </label>
        <p className="text-sm leading-6 text-slate-600">
          {consortiumPreview?.embeddedBidRate ? (
            <>
              Para comprar um imóvel de{" "}
              <strong>{formatCurrency(consortiumPreview.netCreditForProperty)}</strong>{" "}
              usando lance embutido, o crédito contratado precisa ser de{" "}
              <strong>{formatCurrency(consortiumPreview.grossCredit)}</strong>. Dessa
              forma, {formatCurrency(consortiumPreview.embeddedBid)} ficam reservados
              como lance embutido e o restante compõe o valor do imóvel.
            </>
          ) : (
            <>
              Sem lance embutido, o crédito contratado acompanha o valor do imóvel
              informado e não há reserva de 30% para lance.
            </>
          )}
        </p>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-600 md:col-span-2">
        Prazo do consórcio fixado em{" "}
        <strong className="text-si-navy">{FIXED_CONSORTIUM_TERM_MONTHS} meses</strong>{" "}
        para padronizar a comparação com financiamento e investimentos.
      </div>

      <div className="md:col-span-2">
        <Button type="submit" className="w-full md:w-auto">
          <Target className="h-4 w-4" />
          Calcular
        </Button>
      </div>

      {consortiumPreview ? (
        <div className="rounded-md border border-[#8f9bc8] bg-si-sky p-4 md:col-span-2">
          <div className="text-sm font-semibold text-si-blue">
            Prévia do consórcio
          </div>
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-5">
            <PreviewItem
              label="Primeira meia parcela"
              value={formatCurrency(consortiumPreview.firstInstallment)}
            />
            <PreviewItem
              label="Parcela após contemplação"
              value={formatCurrency(consortiumPreview.postContemplationInstallment)}
            />
            <PreviewItem
              label="Lance embutido"
              value={`${formatCurrency(consortiumPreview.embeddedBid)} (${formatPercent(
                consortiumPreview.embeddedBidRate
              )})`}
            />
            <PreviewItem
              label="Lance próprio abatido"
              value={formatCurrency(consortiumPreview.ownBid)}
            />
            <PreviewItem
              label="Aporte em CDI/FIIs"
              value={formatCurrency(consortiumPreview.firstInstallment)}
            />
          </div>
        </div>
      ) : null}
    </form>
  );
}

function Field({
  label,
  error,
  children
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2 text-sm font-medium text-slate-700 md:col-span-1">
      <span>{label}</span>
      {children}
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </div>
  );
}

function PreviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-1 text-base font-bold text-si-navy">{value}</div>
    </div>
  );
}

function parseCurrencyInput(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

function formatCurrencyInput(value: number) {
  if (!value) return "";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0
  }).format(value);
}
