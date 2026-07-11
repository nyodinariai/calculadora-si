"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Mail, MessageCircle, UserRound } from "lucide-react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { formatPhone } from "@/lib/utils";
import { wizardLeadSchema, type WizardLeadInput } from "@/lib/validations";

type LeadStepFormProps = {
  defaultValues?: Partial<WizardLeadInput>;
  onBack: () => void;
  onSubmit: (data: WizardLeadInput) => void;
};

export function LeadStepForm({
  defaultValues,
  onBack,
  onSubmit
}: LeadStepFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<WizardLeadInput>({
    resolver: zodResolver(wizardLeadSchema),
    defaultValues: {
      name: defaultValues?.name ?? "",
      phone: defaultValues?.phone ?? "",
      email: defaultValues?.email ?? "",
      consentAccepted: defaultValues?.consentAccepted ?? false
    }
  });
  const phoneValue = watch("phone");
  const consentAccepted = watch("consentAccepted");

  function handlePhoneChange(value: string) {
    setValue("phone", formatPhone(value), {
      shouldDirty: true,
      shouldValidate: true
    });
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-soft">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-si-blue">
            <UserRound className="h-4 w-4" />
            Seus dados
          </div>
          <h2 className="mt-2 text-2xl font-bold text-si-navy">
            Vamos preparar sua simulação
          </h2>
        </div>
        <p className="max-w-md text-sm leading-6 text-slate-600">
          Preencha as informações abaixo para seguir para a simulação do seu
          imóvel.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 grid gap-4 lg:grid-cols-3">
        <Field label="Nome" error={errors.name?.message}>
          <Input placeholder="Seu nome" {...register("name")} />
        </Field>
        <Field label="WhatsApp" error={errors.phone?.message}>
          <Input
            inputMode="numeric"
            placeholder="(00) 00000-0000"
            {...register("phone")}
            value={phoneValue}
            onChange={(event) => handlePhoneChange(event.target.value)}
          />
        </Field>
        <Field label="E-mail" error={errors.email?.message}>
          <Input
            type="email"
            placeholder="você@email.com"
            {...register("email")}
          />
        </Field>

        <div className="rounded-md bg-si-sky p-4 text-sm leading-6 text-slate-700 lg:col-span-3">
          <div className="flex items-center gap-2 font-semibold text-si-blue">
            <Mail className="h-4 w-4" />
            O relatório completo será enviado em PDF para sua caixa de entrada.
          </div>
          <div className="mt-2 flex items-center gap-2 text-slate-600">
            <MessageCircle className="h-4 w-4 text-si-green" />
            O WhatsApp ajuda nossa equipe a conversar sobre o melhor plano para
            o seu objetivo.
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-700 lg:col-span-3">
          <label className="flex items-start gap-3">
            <Checkbox
              checked={consentAccepted}
              onCheckedChange={(checked) =>
                setValue("consentAccepted", checked === true, {
                  shouldDirty: true,
                  shouldValidate: true
                })
              }
              className="mt-1"
            />
            <span>
              Li e aceito a{" "}
              <Link
                href="/privacidade"
                target="_blank"
                className="font-semibold text-si-blue underline-offset-4 hover:underline"
              >
                Política de Privacidade
              </Link>
              . Autorizo o uso dos meus dados para envio da simulação, do
              relatório e para contato consultivo da SI Consórcios.
            </span>
          </label>
          {errors.consentAccepted?.message ? (
            <span className="mt-2 block text-xs text-red-600">
              {errors.consentAccepted.message}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row lg:col-span-3">
          <Button type="submit">
            Continuar
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button type="button" variant="ghost" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        </div>
      </form>
    </div>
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
    <label className="grid gap-2 text-sm font-medium text-si-navy">
      {label}
      {children}
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </label>
  );
}
