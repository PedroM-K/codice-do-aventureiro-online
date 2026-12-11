# Códice do Aventureiro

Ficha digital interativa em formato de grimório manuscrito, compatível com as regras abertas do **System Reference Document 5.2 (SRD 5.2 — revisão 2024)**. Projeto gratuito, sem fins lucrativos e de código aberto que roda integralmente no navegador com armazenamento local em **IndexedDB**, sem necessidade de servidor, cadastro ou cookies de rastreamento.

## Funcionalidades

- **Ficha inicial em branco e personalizável:** começa zerada para preenchimento manual ou rápido, com escolha da cor de **Escritas & Detalhes** (bordas, marcadores, títulos e selos) e modo **Luz Noturna**.
- **Assistente de Criação & Evolução (Nv 1–20):** suporte às **12 classes**, **9 espécies**, **4 antecedentes de origem** e talentos do **SRD 5.2**, além de subclasses em qualquer nível, **multiclasse** (até 4 classes com soma automática de Dados de Vida e espaços de magia), modos de PV (*Média*, *Rolar DV* ou *Manual*) e campos livres para homebrew.
- **Combate, Vitalidade e Testes:** cálculo automático de C.A. (*Sem Armadura*, *Leve*, *Média*, *Pesada*, *Bárbaro*, *Monge* e *Dracônica* + escudo), **Exaustão** (`-2 × nível` nos testes de d20 e `-1,5 m × nível` no deslocamento), **Inspiração Heroica**, alertas visuais de vitalidade baixa/crítica (`0 PV`) e testes contra a morte.
- **Fólio de Habilidades & Ações:** editor estruturado para ataques, CDs de salvaguarda, curas, vida temporária, bônus de C.A., reservas de cura e cargas com recarga em Descanso Curto/Longo.
- **Rolador de Dados Integrado:** rolagens diretas de perícias, atributos, salvaguardas, iniciativa e ataques com modo normal, vantagem ou desvantagem.
- **Magias, Descansos & Inventário:** espaços de magia automáticos ou manuais, concentração ativa, moedas (`PO`, `PP`, `PC`), carga em kg, **Maestria em Armas** e **Sintonia** (`0/3`).
- **Desktop e Mobile:** layout de livro aberto com folhas duplas no desktop e modo **Códice de Bolso** dedicado para celulares, com barra superior em couro, alternador de fólios (`I` / `II`) e doca inferior de marca-páginas.
- **Portal Inicial (Mestre ou Jogador):** escolha ao abrir o aplicativo entre acessar sua ficha como **Jogador** ou abrir o **Escudo do Mestre** para criar e comandar campanhas.
- **Escudo do Mestre & Mesa Online:** crie campanhas sem precisar de cadastro (com código curto, link de convite e **Chave Secreta do Mestre** para recuperar em outro dispositivo) ou vincule opcionalmente E-mail / Google. Acompanhe PV, C.A., condições, espaços de magia, inspiração, descansos em grupo, rastreador de iniciativa/combate, **edição completa das fichas dos jogadores ao vivo** e **feed compartilhado de rolagens** (com opção de rolagem secreta).
- **Privacidade Local (LGPD) & Impressão:** fontes locais auto-hospedadas, backup/importação em `.JSON`, limpeza total de dados locais e impressão em folha A4.

## Como executar localmente

Requer **Node.js 20+**.

```bash
npm install
npm run dev
```

Para gerar o build de produção e validar tipagem e lint:

```bash
npm run build
npm run lint
```

## Modo Online (Supabase)

Sem variáveis de ambiente configuradas, o aplicativo funciona em **Modo Local (multi-abas)** via `localStorage` e `BroadcastChannel`, permitindo testar o Escudo do Mestre e a ficha do Jogador lado a lado no mesmo navegador.

Para habilitar sincronização pela internet entre dispositivos diferentes:

1. Crie um projeto gratuito no [Supabase](https://supabase.com/).
2. No **SQL Editor** do Supabase, execute o script [`supabase/schema.sql`](./supabase/schema.sql).
3. Em **Authentication → Providers**, habilite **Anonymous Sign-Ins** (e opcionalmente **Email** e **Google**).
4. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

## Tecnologias

- React + TypeScript
- Vite
- Tailwind CSS
- Framer Motion
- Supabase (PostgreSQL, Auth & Realtime — opcional)
- Fontsource (fontes locais auto-hospedadas)
- IndexedDB (`idb`) & Lucide React

## Licença, Privacidade e Termos Legais

- **Código e Interface:** licenciados sob a [Licença MIT](./LICENSE).
- **Regras Abertas (SRD 5.2):**

> *This work includes material from the System Reference Document 5.2 (“SRD 5.2”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.*

Este é um projeto gratuito, independente e sem fins lucrativos, sem afiliação ou endosso da Wizards of the Coast LLC. Nenhum livro proprietário ou PDF de terceiros acompanha este repositório. Consulte [LEGAL.md](./LEGAL.md) para ler os **Termos de Uso**, a **Política de Privacidade (LGPD — Lei nº 13.709/2018)** e os avisos de propriedade intelectual completos.
