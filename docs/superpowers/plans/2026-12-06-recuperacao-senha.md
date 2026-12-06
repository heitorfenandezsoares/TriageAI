# Recuperação de senha por e-mail — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** "Esqueceu sua senha?" envia por e-mail um link de uso único e permite criar uma senha nova, para pacientes e profissionais.

**Architecture:** Módulo `auth` ganha duas rotas públicas (`forgot-password`, `reset-password`), uma entidade `PasswordReset` (só o hash SHA-256 do token), um `MailService` (nodemailer/SMTP Hostinger) e métodos em `UsersService` para achar conta por e-mail e trocar `senhaHash`. O frontend troca as funções simuladas por chamadas à API e lê o token da URL.

**Tech Stack:** NestJS 12 (ESM, imports com `.js`), TypeORM 1.x MySQL, bcrypt, `nodemailer`, Vitest (backend), React + hash routing (frontend).

**Spec:** `docs/superpowers/specs/2026-12-06-recuperacao-senha-design.md`

## Global Constraints

- Token: 32 bytes aleatórios, base64url; no banco só SHA-256 em hex (64 chars). Nunca em log.
- Validade 1 h; no máximo 3 pedidos por e-mail por hora (acima: responde 200 e não envia).
- `forgot-password` responde sempre 200 com `{ message: 'Se a conta existir, enviamos um link para o e-mail cadastrado.' }`.
- `reset-password`: qualquer falha de token → 400 `Link inválido ou expirado.`
- Senha nova: 8–72 caracteres, ao menos uma letra e um número (mesma regra de `register`, mensagem `A senha precisa ter 8+ caracteres, com letra e número.`).
- Variáveis: `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM`, `APP_URL`. Sem config → `Logger.warn` (sem token) e não envia; rota segue 200.
- Link: `${APP_URL}/#/redefinir-senha/<paciente|profissional>?token=<token>`.
- Rotas `@Public()` (o controller de auth já é público). Texto do e-mail em português.
- Não commitar sem o usuário pedir. `node_modules` e `dist` são rastreados pelo git; o usuário já foi avisado.

## Review Focus

- `id` vazio, não-string ou gigante em `forgot-password` → 400/200 sem quebrar (decisão: não-string/vazio → 400 `Informe o e-mail.`; resto segue fluxo).
- E-mail com espaços nas pontas: buscar a conta com `id.trim()` (contas são gravadas como digitadas; sem `toLowerCase`, o MySQL já compara sem diferenciar maiúsculas).
- Mesmo token usado duas vezes → segunda vez 400.
- Token expirado e token inexistente → mesma resposta 400.
- Falha do SMTP (exceção do nodemailer) não pode virar 500 nem revelar se a conta existe.
- Contas de teste cujo "e-mail" não é e-mail válido (ex.: `enfermeiro@triageai.com` inexistente) → 200, nada enviado.

---

### Task 1: Entidade, SQL e dependência

**Files:**
- Create: `backend/src/auth/password-reset.entity.ts`
- Modify: `backend/package.json` (via npm), `database_hostinger.sql`, `backend/database_hostinger.sql`
- Modify: `backend/src/auth/auth.module.ts` (registrar a entidade)

**Interfaces:**
- Produces: `class PasswordReset { id: string; email: string; tipo: 'paciente' | 'profissional'; tokenHash: string; expiraEm: Date; usadoEm: Date | null; criadoEm: Date }`, tabela `password_resets`.

- [ ] **Step 1:** `cd backend && npm install nodemailer && npm install -D @types/nodemailer`.
- [ ] **Step 2:** Criar a entidade `PasswordReset` (`@Entity('password_resets')`, `id` `@PrimaryGeneratedColumn('uuid')`, `email` varchar(254) indexado, `tipo` varchar(20), `tokenHash` varchar(64) único, `expiraEm` datetime, `usadoEm` datetime nullable, `criadoEm` `@CreateDateColumn`), seguindo o estilo de `telemedicine/tele-room.entity.ts`.
- [ ] **Step 3:** Adicionar aos dois `database_hostinger.sql`, logo após `tele_rooms`, `CREATE TABLE IF NOT EXISTS password_resets` com as colunas acima (`id` CHAR(36), `tokenHash` CHAR(64) UNIQUE, índice em `email`, `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`). Os dois arquivos devem ficar idênticos (`diff` sem saída).
- [ ] **Step 4:** Em `auth.module.ts`, `TypeOrmModule.forFeature([PasswordReset])` nos imports.
- [ ] **Step 5:** `cd backend && npx tsc --noEmit -p tsconfig.build.json` sem erros novos.

### Task 2: UsersService — buscar conta e trocar senha

**Files:**
- Modify: `backend/src/users/users.service.ts`, `backend/src/users/users.service.spec.ts`

**Interfaces:**
- Produces:
  - `findAccountByEmail(email: string): Promise<{ tipo: 'paciente' | 'profissional'; email: string } | null>` (procura em `users_professionals`, depois `users`).
  - `updatePassword(tipo: 'paciente' | 'profissional', email: string, senhaHash: string): Promise<boolean>` (true se alterou linha).

- [ ] **Step 1:** Testes (repositórios simulados com `vi.fn`): `findAccountByEmail` retorna `profissional` quando existe em profissionais mesmo que exista em users; retorna `paciente` só em users; `null` se nenhum; `updatePassword('profissional', ...)` chama `update` do repositório de profissionais com `{ senhaHash }` e devolve `true` quando `affected === 1`, `false` quando 0.
- [ ] **Step 2:** Rodar `npx vitest run src/users/users.service.spec.ts` → FAIL.
- [ ] **Step 3:** Implementar os dois métodos conforme assinaturas.
- [ ] **Step 4:** Mesmo comando → PASS (ignorar o teste boilerplate "should be defined" pré-existente se falhar).

### Task 3: MailService

**Files:**
- Create: `backend/src/auth/mail.service.ts`, `backend/src/auth/mail.service.spec.ts`
- Modify: `backend/src/auth/auth.module.ts` (provider)

**Interfaces:**
- Produces: `MailService.enviarRecuperacaoSenha(para: string, link: string): Promise<boolean>` — `true` se enviou, `false` se sem configuração ou se o envio falhou (nunca lança).
- Consumes: `ConfigService` (já global no app) para `MAIL_*`.

- [ ] **Step 1:** Testes com `nodemailer` mockado (`vi.mock('nodemailer')`): (a) com todas as `MAIL_*` chama `createTransport({ host, port: Number, secure: port === 465, auth: { user, pass } })` e `sendMail` com `to`, `from = MAIL_FROM`, assunto `Redefinição de senha — TriageAI` e corpo texto + html contendo o link; retorna `true`. (b) sem `MAIL_HOST` → não chama `createTransport`, retorna `false`. (c) `sendMail` rejeita → retorna `false`, sem lançar. (d) nenhum `Logger` recebe o link/token (espiar `Logger.prototype.warn/error` e conferir que nenhum argumento contém o link).
- [ ] **Step 2:** `npx vitest run src/auth/mail.service.spec.ts` → FAIL.
- [ ] **Step 3:** Implementar `MailService` (`@Injectable`, `import nodemailer from 'nodemailer'` conforme esModuleInterop do projeto; transporte criado sob demanda). Corpo do e-mail em português: explica o pedido, botão/link, "válido por 1 hora", "se não foi você, ignore".
- [ ] **Step 4:** Rodar de novo → PASS.

### Task 4: PasswordResetService (regras de negócio)

**Files:**
- Create: `backend/src/auth/password-reset.service.ts`, `backend/src/auth/password-reset.service.spec.ts`
- Modify: `backend/src/auth/auth.module.ts` (provider)

**Interfaces:**
- Consumes: `UsersService.findAccountByEmail/updatePassword` (Task 2), `MailService.enviarRecuperacaoSenha` (Task 3), `Repository<PasswordReset>` (Task 1), `ConfigService` (`APP_URL`).
- Produces:
  - `solicitar(id: string): Promise<void>` — nunca lança por causa de conta inexistente, limite ou falha de e-mail.
  - `redefinir(token: string, senha: string): Promise<void>` — lança `BadRequestException('Link inválido ou expirado.')` em qualquer falha de token; valida a senha antes (mensagem da regra, 400).
  - Função pura exportada `senhaAceitavel(senha: string): boolean` (regra 8–72 + letra + número) — também usada por `register` no controller (substituir a validação inline duplicada).
  - `hashToken(token: string): string` exportada (SHA-256 hex).

- [ ] **Step 1:** Testes (repositório simulado em memória com `vi.fn`):
  - `solicitar` com conta existente: salva um registro com `tokenHash` de 64 hex, `tipo` correto, `expiraEm` ≈ agora+1 h, e chama `enviarRecuperacaoSenha(email, link)` onde `link` começa com `${APP_URL}/#/redefinir-senha/paciente?token=` (ou `profissional`); o token em claro NÃO é igual ao `tokenHash` salvo e `hashToken(tokenDoLink) === tokenHash`.
  - `solicitar` com conta inexistente: não salva, não envia, resolve sem erro.
  - `solicitar` quando já há 3 registros do e-mail na última hora (`count` simulado = 3): não salva nem envia.
  - `solicitar` com `MailService` retornando `false`: resolve sem erro.
  - `redefinir` válido: chama `updatePassword(tipo, email, hash)` com hash bcrypt que confere (`bcrypt.compare`) com a senha nova, marca `usadoEm`, e invalida os outros tokens não usados do mesmo e-mail (um `update` em massa).
  - `redefinir` token inexistente / expirado / já usado: cada um lança `BadRequestException` com a mesma mensagem `Link inválido ou expirado.` e não chama `updatePassword`.
  - `redefinir` com senha fraca (`abc`, só letras, só números, 73 chars): `BadRequestException` com a mensagem da regra de senha; token não é consumido.
  - `senhaAceitavel`: aceita `abcdefg1`, recusa `abcdefgh`, `12345678`, `abc1`, string de 73 caracteres.
- [ ] **Step 2:** `npx vitest run src/auth/password-reset.service.spec.ts` → FAIL.
- [ ] **Step 3:** Implementar. Token via `randomBytes(32).toString('base64url')`; `hashToken` via `createHash('sha256')`; limite contando registros com `criadoEm > agora-1h` (`MoreThan`); invalidação dos demais com `update({ email, usadoEm: IsNull() }, { usadoEm: agora })` (feita após marcar o atual); bcrypt como em `AuthService.register` (`genSalt` + `hash`).
- [ ] **Step 4:** Rodar de novo → PASS.

### Task 5: Rotas HTTP

**Files:**
- Modify: `backend/src/auth/auth.controller.ts`, `backend/src/auth/auth.controller.spec.ts`

**Interfaces:**
- Consumes: `PasswordResetService.solicitar/redefinir/senhaAceitavel` (Task 4).
- Produces: `POST /auth/forgot-password {id}` → 200 `{ message }`; `POST /auth/reset-password {token, senha}` → 200 `{ message: 'Senha atualizada com sucesso.' }`.

- [ ] **Step 1:** Testes do controller com serviço simulado: `forgotPassword({})`, `({id: 5})` e `({id:'  '})` lançam `BadRequestException('Informe o e-mail.')` (síncrono, como `token` no telemedicine); `({id:'a@b.com'})` chama `solicitar('a@b.com')` e devolve a mensagem fixa do Global Constraints; `resetPassword({token:'', senha:'x'})` → `BadRequestException('Link inválido ou expirado.')`; com token e senha chama `redefinir` e devolve `{ message: 'Senha atualizada com sucesso.' }`. Ajustar a injeção no `auth.controller.spec.ts` existente.
- [ ] **Step 2:** `npx vitest run src/auth/auth.controller.spec.ts` → FAIL (novos testes).
- [ ] **Step 3:** Implementar os dois métodos (`@HttpCode(HttpStatus.OK)`, `@Post`), injetar `PasswordResetService`, e trocar a validação de senha inline de `register` por `senhaAceitavel` (comportamento idêntico).
- [ ] **Step 4:** Rodar de novo → PASS; rodar `npx vitest run` completo: só falham os 7 "should be defined" pré-existentes.
- [ ] **Step 5:** `npm run build` no backend (atualiza `dist`, que é rastreado).

### Task 6: Frontend

**Files:**
- Modify: `frontend/src/auth/servicoAuth.ts`, `frontend/src/paginas/RedefinirSenha.tsx`, `frontend/src/paginas/RecuperarSenha.tsx`, `frontend/src/App.tsx`, `frontend/src/i18n/textos.ts`

**Interfaces:**
- Produces: `solicitarRecuperacao(id: string): Promise<void>` (POST `/auth/forgot-password`, `{id}`); `redefinirSenha(token: string, nova: string): Promise<void>` (POST `/auth/reset-password`, `{token, senha}`); lança `ErroAuth('senha')` ou `ErroAuth('recuperacao')` conforme já usado, usando `ErroApi`/`apiFetch` como `register`.
- Produces: `modoDe` em `App.tsx` ignora a query string (`rota.split('?')[0].endsWith('profissional')`), pois o link traz `?token=`.

- [ ] **Step 1:** Em `servicoAuth.ts` trocar as duas funções simuladas pelas chamadas reais (remover `espera()` se ficar sem uso). 400 de `reset-password` vira erro tratável pela página (distinguir link inválido de erro de rede).
- [ ] **Step 2:** `App.tsx`: ajustar `modoDe`. `RedefinirSenha`: ler `token` de `window.location.hash` (`new URLSearchParams(hash.split('?')[1] ?? '').get('token')`); sem token → card de "link inválido" com botão para `#/recuperar-senha/<modo>`; ao enviar chama `redefinirSenha(token, senha)`; erro 400 mostra `d.linkInvalido`.
- [ ] **Step 3:** `RecuperarSenha.tsx`: remover o botão "simular" (`import.meta.env.DEV`) e o import de `navegar` se ficar sem uso. `textos.ts`: remover `simular` do tipo e dos 3 idiomas; adicionar `linkInvalido` e `pedirOutro` em `redefinir` nos 3 idiomas (pt/en/es); ajustar a frase de `enviado` se mencionar simulação.
- [ ] **Step 4:** `cd frontend && npx tsc -b` (ou `npm run build`) sem erros novos; `npx eslint` nos arquivos tocados sem erros novos (há 7 pré-existentes em outros arquivos).

### Task 7: Verificação e entrega

- [ ] **Step 1:** Teste manual local, se possível: backend com `MAIL_*` vazios → `POST /auth/forgot-password` responde 200 e loga aviso; `POST /auth/reset-password` com token falso → 400.
- [ ] **Step 2:** Entregar ao usuário, em ordem: (1) trocar a senha da caixa `nao-responda` (foi exposta no chat) e criar as variáveis `MAIL_HOST=smtp.hostinger.com`, `MAIL_PORT=465`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM`, `APP_URL=https://app.triageia.com` no hPanel; (2) rodar o `CREATE TABLE password_resets` no phpMyAdmin; (3) subir `backend/dist` (+ `node_modules/nodemailer` e dependências, ou rodar `npm install` pelo hPanel) e reiniciar o app Node; (4) `npm run build` no frontend e subir `frontend/dist` para `public_html/app`; (5) testar com um e-mail real cadastrado.
- [ ] **Step 3:** Atualizar a memória do projeto (`teletriagem-jaas.md` não; criar `recuperacao-senha.md` com variáveis de e-mail e fluxo).
