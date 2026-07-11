import Link from "next/link";

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-si-bg px-4 py-10 text-si-navy">
      <section className="mx-auto max-w-3xl rounded-lg border border-slate-200 bg-white p-6 shadow-soft md:p-8">
        <Link
          href="/"
          className="text-sm font-semibold text-si-blue underline-offset-4 hover:underline"
        >
          Voltar para a calculadora
        </Link>

        <h1 className="mt-6 text-3xl font-bold">Política de Privacidade</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Esta política explica, de forma simples, como a Soluções &
          Investimentos Consórcios trata os dados informados na calculadora
          patrimonial.
        </p>

        <div className="mt-8 grid gap-6 text-sm leading-6 text-slate-700">
          <section>
            <h2 className="text-lg font-bold text-si-navy">Dados coletados</h2>
            <p className="mt-2">
              Coletamos nome, WhatsApp, e-mail e as informações preenchidas na
              simulação, como valor do imóvel, entrada, objetivo e estimativas de
              prazo. Esses dados são fornecidos diretamente pelo usuário.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-si-navy">Finalidade de uso</h2>
            <p className="mt-2">
              Usamos os dados para calcular a simulação, enviar o relatório em
              PDF por e-mail, encaminhar o resumo para nossa equipe comercial e
              realizar contato consultivo sobre consórcio, financiamento e
              planejamento patrimonial.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-si-navy">Compartilhamento</h2>
            <p className="mt-2">
              Os dados podem ser processados por fornecedores necessários para o
              funcionamento da aplicação, como hospedagem, envio de e-mails e
              ferramentas técnicas. Não vendemos dados pessoais.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-si-navy">Direitos do titular</h2>
            <p className="mt-2">
              Você pode solicitar acesso, correção, exclusão ou revogação do
              consentimento relacionado aos seus dados pessoais pelos canais de
              atendimento da Soluções & Investimentos Consórcios.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-si-navy">Segurança e retenção</h2>
            <p className="mt-2">
              Mantemos medidas razoáveis para proteger os dados e conservamos as
              informações pelo tempo necessário para atender às finalidades
              descritas nesta política, cumprir obrigações legais ou resguardar
              direitos.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-si-navy">Contato</h2>
            <p className="mt-2">
              Para assuntos relacionados à privacidade e proteção de dados,
              entre em contato com a equipe da Soluções & Investimentos
              Consórcios pelos canais oficiais de atendimento.
            </p>
          </section>
        </div>

        <p className="mt-8 border-t border-slate-200 pt-5 text-xs text-slate-500">
          Última atualização: julho de 2026.
        </p>
      </section>
    </main>
  );
}
