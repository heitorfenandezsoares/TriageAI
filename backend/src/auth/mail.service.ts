import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private config: ConfigService) {}

  /** Envia o e-mail de recuperação. Nunca lança: devolve false se faltar configuração ou o envio falhar. */
  async enviarRecuperacaoSenha(para: string, link: string): Promise<boolean> {
    const host = this.config.get<string>('MAIL_HOST');
    const user = this.config.get<string>('MAIL_USER');
    const pass = this.config.get<string>('MAIL_PASSWORD');
    const from = this.config.get<string>('MAIL_FROM');
    const port = Number(this.config.get<string>('MAIL_PORT') || 465);
    if (!host || !user || !pass || !from) {
      this.logger.warn('E-mail não configurado (MAIL_HOST/MAIL_USER/MAIL_PASSWORD/MAIL_FROM): recuperação de senha não enviada.');
      return false;
    }
    try {
      const transporte = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
      await transporte.sendMail({
        from,
        to: para,
        subject: 'Redefinição de senha — TriageAI',
        text:
          `Recebemos um pedido para redefinir a senha da sua conta no TriageAI.\n\n` +
          `Para criar uma nova senha, abra o link abaixo (válido por 1 hora):\n${link}\n\n` +
          `Se você não fez esse pedido, ignore este e-mail: sua senha continua a mesma.`,
        html:
          `<p>Recebemos um pedido para redefinir a senha da sua conta no <strong>TriageAI</strong>.</p>` +
          `<p><a href="${link}">Criar nova senha</a> (o link vale por 1 hora e só pode ser usado uma vez).</p>` +
          `<p>Se o botão não abrir, copie este endereço no navegador:<br>${link}</p>` +
          `<p>Se você não fez esse pedido, ignore este e-mail: sua senha continua a mesma.</p>`,
      });
      return true;
    } catch (e) {
      this.logger.error(`Falha ao enviar e-mail de recuperação: ${e instanceof Error ? e.message : 'erro desconhecido'}`);
      return false;
    }
  }
}
