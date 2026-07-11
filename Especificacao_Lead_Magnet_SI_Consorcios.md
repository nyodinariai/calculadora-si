# Especificação do Projeto --- Lead Magnet SI Consórcios

> Documento funcional para implementação pelo Codex.

## 1. Objetivo

Desenvolver uma aplicação em **Next.js** hospedada na **Vercel** que
funcione como um **Lead Magnet** para geração de oportunidades de
negócio da SI Consórcios.

O objetivo principal é permitir que um visitante compare quatro
estratégias para aquisição de um imóvel:

1.  Consórcio Imobiliário
2.  Financiamento Imobiliário
3.  Investimento em Tesouro Selic/CDI
4.  Investimento em Fundos Imobiliários (FIIs)

A ferramenta deve entregar valor imediatamente, exibindo um comparativo
visual na tela. Somente após visualizar o resultado o usuário poderá
optar por receber o relatório por e-mail, momento em que os dados do
lead serão capturados.

------------------------------------------------------------------------

# 2. Objetivos de negócio

-   Gerar leads qualificados.
-   Demonstrar matematicamente as vantagens do consórcio.
-   Posicionar a SI como consultoria patrimonial.
-   Servir como ponto de entrada para o atendimento comercial.

Não é objetivo do MVP:

-   Banco de dados
-   Login
-   Área administrativa
-   CRM
-   Histórico de simulações

------------------------------------------------------------------------

# 3. Stack

-   Next.js (App Router)
-   TypeScript
-   Tailwind CSS
-   shadcn/ui
-   React Hook Form
-   Zod
-   Recharts
-   Resend
-   Deploy na Vercel

------------------------------------------------------------------------

# 4. Fluxo do usuário

Landing Page

↓

Preenche dados da simulação

↓

Calcula

↓

Mostra Dashboard completo

↓

CTA

"Receba este relatório por e-mail"

↓

Nome Telefone E-mail

↓

Enviar

↓

Cliente recebe relatório

SI recebe lead + simulação

↓

Botão WhatsApp

------------------------------------------------------------------------

# 5. Landing Page

## Hero

Título:

> Descubra a forma mais inteligente de conquistar seu imóvel.

Subtítulo:

> Compare Consórcio, Financiamento, Tesouro Selic e Fundos Imobiliários
> e veja qual estratégia pode fazer mais sentido para o seu patrimônio.

Botão:

> Simular Agora

------------------------------------------------------------------------

## Benefícios

-   Compare antes de decidir.
-   Descubra o custo real do financiamento.
-   Veja quanto você pode economizar.
-   Tome uma decisão baseada em números.

------------------------------------------------------------------------

# 6. Formulário

Campos:

-   Valor do imóvel
-   Entrada disponível
-   Prazo (meses)
-   Estimativa de contemplação
-   Valor disponível para investir mensalmente
-   Objetivo:
    -   Comprar
    -   Investir
    -   Construir
    -   Trocar imóvel

Não solicitar e-mail nesta etapa.

------------------------------------------------------------------------

# 7. Dashboard de Resultado

## Gráfico

Comparação acumulada de:

-   Consórcio
-   Financiamento
-   Selic/CDI
-   Fundos Imobiliários

## Cards Resumo

-   Economia vs Financiamento
-   Total pago Consórcio
-   Total pago Financiamento
-   Tempo para atingir patrimônio via Selic
-   Tempo para atingir patrimônio via FIIs

## Comparativo Geral

  Estratégia        Entrada   Parcela/Aporte   Prazo   Resultado
  --------------- --------- ---------------- ------- -----------
  Consórcio             ...              ...     ...         ...
  Financiamento         ...              ...     ...         ...
  Selic                 ...              ...     ...         ...
  FIIs                  ...              ...     ...         ...

## Cards Individuais

### Consórcio

-   Primeira parcela
-   Parcela após contemplação
-   Total pago
-   Correção monetária
-   Economia
-   Mês estimado de contemplação

### Financiamento

-   Valor financiado
-   Primeira parcela
-   Última parcela
-   Total pago
-   Juros pagos

### Tesouro Selic

-   Tempo para atingir o valor do imóvel
-   Total investido
-   Patrimônio final

### FIIs

-   Tempo para atingir patrimônio
-   Dividend Yield utilizado
-   Patrimônio final

------------------------------------------------------------------------

# 8. Captura de Lead

Após o dashboard:

## Texto

> Gostou da simulação?

> Receba gratuitamente este relatório no seu e-mail e converse com um
> especialista.

Campos:

-   Nome
-   Telefone
-   E-mail

Botão:

Receber relatório

------------------------------------------------------------------------

# 9. Envio de e-mails

## Cliente

Assunto:

Seu comparativo patrimonial está pronto.

Conteúdo:

Resumo da simulação.

Botão WhatsApp.

------------------------------------------------------------------------

## SI Consórcios

Assunto:

Novo Lead - Simulador Patrimonial

Conteúdo:

Dados do lead

-   

Todos os parâmetros utilizados

-   

Resumo completo dos resultados

O objetivo é que o consultor consiga abrir o e-mail e já saiba
exatamente qual simulação o cliente realizou.

------------------------------------------------------------------------

# 10. Arquitetura

``` text
app/
 ├── page.tsx
 ├── resultado/
 ├── api/send-report/

components/
 ├── landing/
 ├── dashboard/
 ├── forms/
 ├── charts/
 ├── emails/

lib/
 ├── calculations/
 │      consortium.ts
 │      financing.ts
 │      investment.ts
 │      comparison.ts
 ├── config.ts
 ├── validations.ts
```

# 11. Premissas

As premissas financeiras devem ficar centralizadas em config.ts.

Exemplos:

-   Taxa administrativa
-   Correção anual
-   Juros financiamento
-   TR
-   CDI
-   Dividend Yield

Nunca deixar números "hardcoded" nos componentes.

------------------------------------------------------------------------

# 12. Regras dos cálculos

Implementar módulos independentes para:

-   calculateConsortium()
-   calculateFinancing()
-   calculateInvestment()
-   calculateComparison()

Todos os cálculos devem ser desacoplados da interface.

------------------------------------------------------------------------

# 13. UX

Princípios:

-   Poucos campos.
-   Resultado rápido.
-   Dashboard bonito.
-   Gráficos claros.
-   Responsivo.
-   Visual inspirado no site institucional da SI.

Paleta:

-   Azul escuro
-   Azul SI
-   Branco
-   Verde (economia)
-   Laranja (financiamento)

------------------------------------------------------------------------

# 14. Evolução futura (não implementar agora)

-   PDF
-   CRM
-   Histórico de simulações
-   Compartilhamento
-   Diagnóstico completo
-   Painel administrativo
-   Banco de dados
-   Login

------------------------------------------------------------------------

# 15. Critérios de aceite

-   Landing Page funcional.
-   Simulação funcionando.
-   Dashboard completo.
-   Comparativo entre as quatro estratégias.
-   Gráficos.
-   Captura opcional do lead.
-   Dois e-mails enviados.
-   Deploy na Vercel.
-   Código organizado.
-   Componentização.
-   TypeScript.
-   Responsivo.

------------------------------------------------------------------------

# 16. Filosofia do produto

O simulador não deve vender apenas um consórcio.

Ele deve demonstrar, através de dados e comparações, qual estratégia
patrimonial faz mais sentido para o usuário.

O consórcio deve surgir naturalmente como a melhor alternativa quando os
números indicarem essa vantagem.

A ferramenta deve transmitir confiança, transparência e inteligência
financeira, posicionando a SI Consórcios como uma consultoria
especializada em construção de patrimônio, e não apenas como uma empresa
que comercializa consórcios.
