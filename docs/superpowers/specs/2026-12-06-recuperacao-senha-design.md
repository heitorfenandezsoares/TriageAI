# Design: Recuperação de senha por e-mail

Data: 2026-12-06 · Tamanho: mudança média (design curto)

## Intenção e porquê
A tela "Esqueceu sua senha?" existe mas é simulada: `solicitarRecuperacao` e `redefinirSenha`
(frontend/src/auth/servicoAuth.ts) só esperam 400 ms; o backend não tem rota nem envio de e-mail.
O usuário (TCC) quer que funcione de verdade: receber um e-mail e criar uma senha nova.

## Objetivos
- Paciente e profissional recuperam o acesso por um link enviado ao e-mail cadastrado.
- Link de uso único, com validade curta; a tela nunca revela se a conta existe.

## Não objetivos
- 2FA, SMS, derrubar sessões já abertas (o JWT de login continua valendo até vencer, no máximo 1 h),
  rate limit por IP, e-mails de boas-vindas ou outros e-mails.

## Anti-objetivos
- Guardar o token em claro no banco ou nos logs.
- Responder diferente para e-mail existente e inexistente.
- Senha fraca: a nova senha segue a regra do cadastro (8–72 caracteres, com letra e número).

## Abordagens consideradas (escolhida pelo usuário: A)
- **A. Caixa de e-mail da Hostinger via SMTP + `nodemailer`** (escolhida): envia a qualquer destinatário, sem domínio extra a verificar.
- B. Serviço por API (Resend/Brevo): sem biblioteca, mas exige conta, DNS e só entrega ao dono da conta até verificar o domínio.

## Design

### Backend (módulo `auth`, rotas públicas)
- **Tabela `password_resets`** (SQL em `database_hostinger.sql`, rodado por você no phpMyAdmin, pois `synchronize` está desligado):
  `id` (uuid), `email`, `tipo` (`paciente` | `profissional`), `tokenHash` (SHA-256, 64 hex), `expiraEm`, `usadoEm` (nullable), `criadoEm`.
- `POST /auth/forgot-password` `{ id }`: sempre responde 200 com a mesma mensagem. Se existir conta (procura em `users_professionals`, depois em `users`),
  cria token aleatório (32 bytes, base64url), guarda só o hash, validade 1 h, e envia o e-mail com o link.
  Limite: no máximo 3 pedidos por e-mail por hora (conta no banco); acima disso responde 200 e não envia.
- `POST /auth/reset-password` `{ token, senha }`: valida a senha, acha o token pelo hash, confere que não foi usado nem expirou,
  troca o `senhaHash` (bcrypt) na tabela certa, marca o token como usado e invalida os outros tokens do mesmo e-mail.
  Qualquer falha de token responde 400 com a mesma mensagem genérica ("Link inválido ou expirado").
- **Serviço de e-mail** (`MailService`, `nodemailer`): lê `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM` e `APP_URL`
  (ex.: `https://app.triageia.com`). Se faltar configuração, registra um aviso (sem o token) e não envia; a rota continua respondendo 200.
  Texto em português, com o link `APP_URL/#/redefinir-senha/<modo>?token=<token>`.

### Frontend
- `solicitarRecuperacao(id)` chama `POST /auth/forgot-password`; `redefinirSenha(token, nova)` chama `POST /auth/reset-password`.
- `RedefinirSenha` lê o `token` da URL; sem token mostra "link inválido" com botão para pedir outro; erro 400 mostra a mensagem de link expirado.
- Remove o botão "Simular abertura do link" e o texto de simulação.

## Decisões minhas (para você conferir)
- Vale para as duas tabelas (pacientes e profissionais). Contas de teste com e-mail inexistente (ex.: `enfermeiro@triageai.com`) simplesmente não recebem nada.
- Validade 1 h; 3 pedidos por e-mail por hora.
- `nodemailer` e `@types/nodemailer` entram em `backend/package.json`; como `node_modules` está no git, a instalação adiciona arquivos ao repositório.

## Fica para quem constrói
- Texto e visual do e-mail; mensagens de erro; testes unitários do serviço (token expirado, usado, inexistente, limite por hora, e-mail inexistente com mesma resposta).

## Pré-requisitos do usuário
1. Criar a caixa de e-mail grátis da Hostinger (ex.: `nao-responda@triageia.com`).
2. Colocar no app Node.js as variáveis: `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM`, `APP_URL`.
3. Rodar no phpMyAdmin o `CREATE TABLE` de `password_resets` (eu forneço o comando).
