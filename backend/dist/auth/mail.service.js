var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var MailService_1;
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
let MailService = MailService_1 = class MailService {
    config;
    logger = new Logger(MailService_1.name);
    constructor(config) {
        this.config = config;
    }
    async enviarRecuperacaoSenha(para, link) {
        const host = this.config.get('MAIL_HOST');
        const user = this.config.get('MAIL_USER');
        const pass = this.config.get('MAIL_PASSWORD');
        const from = this.config.get('MAIL_FROM');
        const port = Number(this.config.get('MAIL_PORT') || 465);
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
                text: `Recebemos um pedido para redefinir a senha da sua conta no TriageAI.\n\n` +
                    `Para criar uma nova senha, abra o link abaixo (válido por 1 hora):\n${link}\n\n` +
                    `Se você não fez esse pedido, ignore este e-mail: sua senha continua a mesma.`,
                html: `<p>Recebemos um pedido para redefinir a senha da sua conta no <strong>TriageAI</strong>.</p>` +
                    `<p><a href="${link}">Criar nova senha</a> (o link vale por 1 hora e só pode ser usado uma vez).</p>` +
                    `<p>Se o botão não abrir, copie este endereço no navegador:<br>${link}</p>` +
                    `<p>Se você não fez esse pedido, ignore este e-mail: sua senha continua a mesma.</p>`,
            });
            return true;
        }
        catch (e) {
            this.logger.error(`Falha ao enviar e-mail de recuperação: ${e instanceof Error ? e.message : 'erro desconhecido'}`);
            return false;
        }
    }
};
MailService = MailService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [ConfigService])
], MailService);
export { MailService };
//# sourceMappingURL=mail.service.js.map