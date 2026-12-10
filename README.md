# Chatbot Frontend

Frontend do assistente conversacional de atendimento. A aplicação tem duas etapas:

1. **US 01 — Acolhimento e Identificação da Usuária** (`Acolhimento.tsx`): saudação da assistente e
   validação de CPF, e-mail ou código de acesso.
2. **US 06 — Abertura e Registro Assistido de Solicitações** (`Home.tsx`): a usuária conversa com a
   assistente (Lia), que coleta os dados da solicitação e devolve um protocolo.

O backend (Spring Boot) vive em repositório separado e hoje expõe **uma única rota**:
`GET /api/conversas`. As rotas de identificação da US 01 ainda não existem — por isso a etapa de
acolhimento roda com mocks e o app cai na tela da US 06 quando `VITE_USAR_MOCK=false`. Detalhes em
[Endpoints](#endpoints).

As personas, as user stories e as convenções de UI estão documentadas em
[`contexto-front.md`](./contexto-front.md) — documento de referência. Onde ele divergir do código
do backend, vale o código.

## Stack

| Item | Versão |
|---|---|
| Vite | 8.3 |
| React | 19 |
| TypeScript | 5.7 |
| Tailwind CSS | 4 (via `@tailwindcss/postcss`) |
| shadcn/ui | estilo `base-nova`, sobre Base UI (`@base-ui/react` 1.5) |
| Ícones | `lucide-react` |
| Merge de classes | pacote `cn` |
| Gerenciador de pacotes | pnpm 12.3.4 (via Corepack) |

## Requisitos

- **Node.js 24** (testado com 24.20.0)
- **pnpm** — declarado no `package.json` (`packageManager: pnpm@12.3.4`). Se não estiver
  instalado, o Corepack resolve, sem precisar de `npm i -g`:

```bash
corepack enable pnpm
```

Use `pnpm`, não `npm`: o projeto tem `pnpm-lock.yaml`, e `package-lock.json` está no
`.gitignore` para evitar dois lockfiles concorrentes.

## Como rodar

```bash
pnpm install
pnpm dev
```

Abre em <http://localhost:3000>.

| Script | O que faz |
|---|---|
| `pnpm dev` | Servidor de desenvolvimento — porta **3000** |
| `pnpm build` | Build de produção em `dist/` |
| `pnpm preview` | Serve o build de produção — porta **4173** |
| `pnpm exec tsc --noEmit` | Typecheck |

## Estrutura

```
.
├── index.html            # entry point do Vite
├── main.tsx              # bootstrap do React
├── App.tsx               # compõe US 01 -> US 06 (sem router)
├── Acolhimento.tsx       # tela da US 01 (saudação + identificação)
├── Home.tsx              # tela da US 06 (chat + resumo da solicitação)
├── globals.css           # Tailwind + tokens de tema do shadcn/ui
├── vite.config.ts        # alias "@" -> raiz; dev na 3000; proxy /api -> :8080
├── services/             # única camada que conhece a API
│   ├── http.ts           # baseURL, fetch e erro (nenhum fetch fora daqui)
│   ├── identificacao.ts  # obterAcolhimento, identificarUsuaria
│   ├── conversas.ts      # listarConversas, criarConversa
│   ├── mensagens.ts      # listarMensagens, enviarMensagem
│   ├── solicitacoes.ts   # criarSolicitacao (reservado, ainda mock)
│   └── app.ts            # usuário/resumo/opções e flag de mock
├── mocks/data.ts         # dados mockados, com os mesmos tipos da API
├── lib/types.ts          # Conversa, Mensagem, Acolhimento, Pagina<T>, ...
├── lib/identificacao.ts  # validação e máscara de CPF, e-mail e código
├── lib/utils.ts          # helper `cn` (clsx + tailwind-merge)
├── components/ui/        # componentes shadcn/ui
└── public/               # ícones e placeholders
```

## Dados e integração com a API

**Todo acesso a dados passa por `services/`.** Enquanto `USAR_MOCK` for verdadeiro (padrão em
desenvolvimento), as funções devolvem o conteúdo de `mocks/data.ts`:

```ts
// services/http.ts
export const USAR_MOCK = import.meta.env.VITE_USAR_MOCK !== 'false'
```

Com `VITE_USAR_MOCK=false` as chamadas HTTP reais são usadas. Nenhum componente muda — as telas
importam apenas de `@/services/*`, nunca dos mocks. Regra prática: **se aparecer `fetch(` em um
`.tsx`, a arquitetura falhou.**

### Endpoints

**Hoje o backend tem uma única rota:** `GET /api/conversas` (paginada). O modelo é
`Conversa -> Mensagem`; não existe `/api/messages`, nem `sessionId`.

```json
{
  "conteudo": [
    { "id": 1, "cliente": { "id": 1, "nome": "Mariana Souza" }, "canal": "WEB", "status": "ATIVA",
      "iniciadaEm": "2026-10-23T14:02:11", "ultimaInteracaoEm": "2026-10-23T14:09:40" }
  ],
  "pagina": 0, "tamanho": 20, "totalElementos": 1, "totalPaginas": 1
}
```

#### Contrato-alvo (o front já está escrito contra ele)

| Rota | Corpo | Retorno | Status |
|---|---|---|---|
| `GET /api/conversas` | — | `Pagina<Conversa>` | ✅ existe |
| `GET /api/conversas/{id}/mensagens` | — | `Pagina<Mensagem>` crescente | ✅ existe |
| `POST /api/conversas/{id}/mensagens` | `{ "conteudo": "..." }` | `201` + `Mensagem` | ✅ existe |
| `POST /api/conversas/{id}/solicitacoes` | `{ "descricao": "..." }` | `201` + `SolicitacaoRegistrada` | ✅ existe (US 06) |
| `POST /api/conversas` | `{ "clienteId": 1, "canal": "WEB" }` | `201` + `Conversa` | ✅ existe |
| `GET /api/acolhimento` | — | `Acolhimento` | ✅ existe (US 01) |
| `POST /api/identificacao` | `{ "tipo": "CPF", "valor": "..." }` | `200` + `ClienteIdentificado` | ✅ existe (US 01) |
| `GET /api/conversas/{id}/contexto` | — | `ContextoAtendimento` | ✅ existe (US 08) |

O `POST` de mensagem **não recebe remetente**: o backend grava como `CLIENTE`, e quem grava
`CHATBOT` é a lógica do assistente. Isso impede a tela de forjar o remetente.

Para a US 06, `criarSolicitacao()` chama `POST /api/conversas/{id}/solicitacoes`: o backend deriva o
cliente da conversa e gera o protocolo, então a tela envia apenas a `descricao` coletada no chat.

#### US 01 — acolhimento e identificação

As duas rotas existem no backend desde a US 01. Com `USAR_MOCK` ligado, `obterAcolhimento()` e
`identificarUsuaria()` devolvem `mocks/data.ts`; com `VITE_USAR_MOCK=false`, chamam a API de verdade.
O backend responde `404` para cadastro inexistente e `400` para formato recusado, e o serviço traduz
esses status em `ErroIdentificacao` (`NAO_ENCONTRADO` / `FORMATO`); qualquer outra falha vira
`INDISPONIVEL`. `App.tsx` sempre abre a tela da US 01 antes do chat.

O `Acolhimento` traz a saudação já renderizada pela persona (nome, papel e tom vêm do serviço, não
do componente), a lista de identificadores aceitos e a flag `requerIdentificacao` — que permite
pular a etapa quando o fluxo não exigir validação cadastral.

Credenciais do mock (também visíveis em “Dados para demonstração”, na própria tela):

| Identificador | Valor |
|---|---|
| CPF | `123.456.789-09` |
| E-mail | `mariana.souza@exemplo.com` |
| Código de acesso | `MARIANA2026` |

Qualquer outro valor com formato válido simula **cadastro não encontrado**. Formatos inválidos são
barrados no cliente, com mensagem amigável e sem limpar o que já foi digitado.

#### Valores de enum

```
remetente: CLIENTE | CHATBOT | ATENDENTE | SISTEMA
status:    ATIVA | AGUARDANDO_ATENDIMENTO_HUMANO | EM_ATENDIMENTO_HUMANO | ENCERRADA
```

#### Mapeamento de campos

Tudo em pt-BR, traduzido **uma vez** em `services/` — nenhum componente conhece estes nomes:

| Backend | Front |
|---|---|
| `remetente` | `Mensagem.remetente` |
| `conteudo` | `Mensagem.conteudo` |
| `enviadaEm` | `Mensagem.enviadaEm` |
| `conteudo` (paginação) | `Pagina.conteudo` — atenção: é `conteudo`, não `content` |

`enviadaEm` é `LocalDateTime` **sem offset**: `new Date("2026-10-23T14:02:11")` interpreta como
hora local — correto se servidor e cliente estiverem no mesmo fuso. Não acrescente `Z`; alinhe o
servidor com `TZ=America/Sao_Paulo`.

#### Rotas de infraestrutura

| Rota | Observação |
|---|---|
| `GET /actuator/health` | `{"groups":["liveness","readiness"],"status":"UP"}` |
| `GET /actuator/health/liveness` · `/readiness` | Health check de orquestrador |
| `GET /` | Serve o `static/index.html` |

`/actuator/info` só aparece com o perfil `prod` ativo (que expõe `health,info`). No perfil padrão,
só `health` é exposto.

`criarSolicitacao()` valida a descrição no cliente antes de chamar a API (1 a 1000 caracteres) e
propaga `ErroHttp` quando o backend recusa — por exemplo `409` para conversa já encerrada.

### URL da API

As chamadas usam **caminho relativo** (`/api/...`). O padrão de `VITE_API_URL` é vazio = mesma
origem.

| Ambiente | Como `/api` chega no backend |
|---|---|
| `pnpm dev` | Proxy do Vite (`vite.config.ts`) → `http://localhost:8080` |
| `pnpm preview` | Sem proxy: defina `VITE_API_URL=http://localhost:8080` no build para testar local |
| Produção (EC2) | Nginx na mesma origem, com `/api` → Spring Boot |

Se precisar de outra origem, copie `.env.example` para `.env.local` e defina `VITE_API_URL`.
Atenção: essa variável é resolvida em **build time** — com URL absoluta, trocar de ambiente exige
rebuild.

### Mock vs. API real

`VITE_USAR_MOCK` é **build time**: o valor é congelado no bundle durante `pnpm build`. Definir a
variável no servidor da EC2 depois do build **não tem efeito** — para trocar, rebuilde.

| Onde | Arquivo / forma | Efeito |
|---|---|---|
| Sua máquina | `.env.local` (gitignored) | só o `pnpm dev` local |
| Build de produção | `.env.production` (versionado) | todo `pnpm build` |
| Pontual / CI | variável de ambiente no comando | tem prioridade sobre os arquivos |

O `.env.production` já vem com `VITE_USAR_MOCK=false` e `VITE_API_URL` vazio (mesma origem). Para
gerar um build mockado de propósito, sobrescreva:

```bash
VITE_USAR_MOCK=true pnpm build              # bash
$env:VITE_USAR_MOCK="true"; pnpm build      # PowerShell
```

Precedência do Vite: `.env` → `.env.local` → `.env.[mode]` → `.env.[mode].local`; variáveis de
ambiente do processo vencem todos. Depois de editar um `.env*`, **reinicie o `pnpm dev`** — o Vite
só lê env na inicialização.

### CORS

Com o proxy do Vite (dev) e com Nginx/ALB na frente (produção), a requisição sai como **mesma
origem** — CORS não é necessário. Ele só entra em jogo se você usar `VITE_API_URL` absoluto para
outro host; nesse caso a origem exata (`esquema://host:porta`) precisa estar liberada no backend.

## O que já está implementado

### US 01 — Acolhimento e Identificação

- Tela de entrada com saudação vinda da persona (`services/identificacao.ts`), sem texto fixo no
  componente
- Identificação por **CPF, e-mail ou código de acesso**, com seleção acessível (radios nativos)
- Validação de formato no cliente (CPF com dígitos verificadores, e-mail e código) e revalidação no
  serviço — erro amigável, campo preservado e foco de volta no input
- Estados de **carregando** (`Skeleton`), **pronto**, **erro de carregamento** (com tentar
  novamente), **validando** e **sucesso**
- Após validar, a usuária é tratada pelo **primeiro nome** e o CPF aparece apenas mascarado
  (`***.***.***-**`); o valor cru sai do estado da tela
- Ação “Não sou eu” para trocar a identificação e continuar no mesmo canal
- Fluxo sem identificação suportado por `requerIdentificacao=false`
- Auditoria axe (WCAG 2 A/AA) sem violações na tela

### US 02 — Resolução de Dúvidas via Base de Diretrizes Oficial

- A pergunta digitada no chat é enviada por `enviarMensagem()`; o backend grava a resposta da Lia
  (fundamentada nos documentos oficiais, com `Fonte: ...`) no histórico da conversa
- Após o envio, `Home.tsx` relê a página mais recente com `listarMensagens()` e acrescenta só as
  mensagens novas, preservando as antigas já carregadas
- Indicador “Lia está consultando as diretrizes oficiais…” (`role="status"`) enquanto a resposta
  não chega
- No modo mock, a resposta da assistente é simulada para manter o fluxo coerente

### US 06 — Abertura de Solicitação

- Tela da US 06 com a assistente, sugestões de resposta e card de resumo da solicitação
- **Quatro estados**: carregando (`Skeleton`), vazio, erro (com “Tentar novamente”, preservando o
  texto digitado) e sucesso (protocolo + estimativa de retorno)
- Fluxo de registro explícito (`ocioso → enviando → sucesso | erro`) — o registro nunca acontece
  sozinho
- **Integrado à API**: `POST /api/conversas/{id}/solicitacoes` devolve o protocolo gerado no backend
  e a estimativa de retorno. A `descricao` enviada é o último relato da cliente no chat — sem ele,
  cai no tipo do resumo
- Depois do sucesso, o histórico é relido para exibir a confirmação que o backend gravou como
  mensagem do bot (com o protocolo)
- `Enter` envia; `Shift+Enter` quebra linha
- `aria-live` no histórico do chat e `role="alert"` nos erros

### US 08 — Painel do atendente

- Fila de conversas aguardando atendimento humano, com assumir e responder
- Ao assumir, busca `GET /api/conversas/{id}/contexto` e exibe a **ficha do cliente** (CPF
  mascarado, e-mail, telefone, desde quando é cliente, totais de conversas e solicitações), o
  **motivo da transferência** e o trecho da **última mensagem da cliente**
- Falha ao carregar a ficha não impede o atendimento: a transcrição já carregada continua utilizável

## O que ainda não existe

- Slot filling guiado da US 06 (as perguntas obrigatórias, uma por vez) e o passo de revisão com
  validação explícita da usuária
- Stepper de 4 etapas; `Sheet` de resumo no mobile; `RadioGroup` e `Toast`
- Header `X-Trace-Id` por conversa (observabilidade)
- Testes automatizados
- Aplicação dos tokens de tema do `contexto-front.md` (primária `#2563EB`): `Home.tsx` e
  `Acolhimento.tsx` ainda usam cores em hex, como `#253a83`
- O bloco `.dark` em `globals.css` é inerte — o app é light-only por decisão; pode ser removido