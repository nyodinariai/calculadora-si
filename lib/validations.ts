import { z } from "zod";

const consentSchema = z.boolean().refine(Boolean, {
  message: "Aceite a Política de Privacidade para continuar"
});

export const simulationSchema = z.object({
  propertyValue: z.coerce.number().min(100000, "Informe pelo menos R$ 100.000"),
  downPayment: z.coerce.number().min(0, "Entrada inválida"),
  termMonths: z.coerce.number().int().min(36).max(240),
  contemplationMonth: z.coerce.number().int().min(1).max(240),
  monthlyInvestment: z.coerce.number().default(0),
  useEmbeddedBid: z.boolean(),
  objective: z.enum(["comprar", "investir", "construir", "trocar"])
}).refine((data) => data.downPayment < data.propertyValue, {
  path: ["downPayment"],
  message: "A entrada deve ser menor que o valor do imóvel"
}).refine((data) => data.contemplationMonth <= data.termMonths, {
  path: ["contemplationMonth"],
  message: "A contemplação deve ocorrer dentro do prazo de 220 meses"
});

export const leadSchema = z.object({
  name: z.string().min(3, "Informe seu nome"),
  phone: z.string().min(10, "Informe um telefone válido"),
  email: z.string().email("Informe um e-mail válido"),
  consentAccepted: consentSchema
});

export const pdfAttachmentSchema = z.object({
  filename: z.string().min(1, "Nome do arquivo inválido"),
  content: z.string().min(1, "Arquivo PDF inválido")
});

export const downloadLeadSchema = z.object({
  name: z.string().min(3, "Informe seu nome"),
  phone: z.string().min(10, "Informe um WhatsApp válido")
});

export const reportLeadSchema = z.object({
  name: z.string().min(3, "Informe seu nome"),
  phone: z.string().min(10, "Informe um WhatsApp válido"),
  wantsEmail: z.boolean(),
  email: z.string().optional()
}).refine((data) => !data.wantsEmail || z.string().email().safeParse(data.email).success, {
  path: ["email"],
  message: "Informe um e-mail válido"
});

export const wizardLeadSchema = z.object({
  name: z.string().min(3, "Informe seu nome"),
  phone: z.string().min(10, "Informe um WhatsApp válido"),
  email: z.string().email("Informe um e-mail válido"),
  consentAccepted: consentSchema
});

export type SimulationInput = z.infer<typeof simulationSchema>;
export type LeadInput = z.infer<typeof leadSchema>;
export type PdfAttachmentInput = z.infer<typeof pdfAttachmentSchema>;
export type DownloadLeadInput = z.infer<typeof downloadLeadSchema>;
export type ReportLeadInput = z.infer<typeof reportLeadSchema>;
export type WizardLeadInput = z.infer<typeof wizardLeadSchema>;
