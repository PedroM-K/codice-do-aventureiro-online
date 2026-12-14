# Códice do Aventureiro

Ficha digital de D&D (SRD 5.2) e Escudo do Mestre em formato de grimório, feita para rodar direto no navegador — tanto no computador quanto no celular.

Demo: https://pedrom-k.github.io/codice-do-aventureiro-online/

---

## O que tem no projeto

### Para Jogadores
- Ficha completa (perfil, atributos, perícias, habilidades/ações, magias, inventário e moedas) salva localmente no navegador (`IndexedDB`).
- Assistente de criação e evolução (nível 1–20, multiclasse, cálculos automáticos de C.A., proficiência, espaços de magia, exaustão e descansos).
- Rolador de dados integrado (normal, vantagem e desvantagem).
- Personalização da cor de detalhes/bordas (inclusive por código HEX), backup/importação em `.JSON` e impressão em A4.
- Conexão à mesa do Mestre por código ou link de convite, com sincronização da ficha e feed de rolagens em tempo real.

### Para Mestres
- Criação de campanhas com código curto, link de convite e chave de recuperação (`MESTRE-XXXX-XXXX`), sem obrigar cadastro.
- Login opcional com Google ou e-mail para manter as campanhas sincronizadas entre dispositivos.
- Acompanhamento ao vivo dos jogadores (PV com dano/cura rápido, C.A., percepção passiva, condições, inspiração e descansos individuais ou em grupo).
- Edição completa de qualquer ficha da campanha em tempo real.
- Feed compartilhado de rolagens (com opção de rolagem secreta) e rastreador de iniciativa/combate.

---

## Rodar localmente

Requer **Node.js 20+**.

```bash
npm install
npm run dev
```

Build e verificação:

```bash
npm run build
npm run lint
```

---

## Modo Online (Supabase)

Sem variáveis de ambiente configuradas, o projeto roda em modo local (sincronizando abas do mesmo navegador via `localStorage` e `BroadcastChannel`).

Para conectar a um banco online no [Supabase](https://supabase.com/):

1. Crie um projeto no Supabase e execute o arquivo [`supabase/schema.sql`](./supabase/schema.sql) no **SQL Editor**.
2. Em **Authentication → Providers**, habilite **Anonymous Sign-Ins** (e **Google** / **Email**, se quiser login de Mestre).
3. Em **Authentication → URL Configuration**, adicione a URL do seu site em **Site URL** e **Redirect URLs**.
4. Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.

---

## Stack

React, TypeScript, Vite, Tailwind CSS, Framer Motion, IndexedDB (`idb`) e Supabase.

---

## Licença

Código licenciado sob a [Licença MIT](./LICENSE). Detalhes de privacidade e termos estão em [LEGAL.md](./LEGAL.md).

> *This work includes material from the System Reference Document 5.2 (“SRD 5.2”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.*

**Autor:** [Pedro Moreira de Souza](https://github.com/PedroM-K)
