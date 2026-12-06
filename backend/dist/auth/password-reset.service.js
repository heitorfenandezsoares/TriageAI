var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { UsersService } from '../users/users.service.js';
import { MailService } from './mail.service.js';
import { PasswordReset } from './password-reset.entity.js';
const VALIDADE_MS = 60 * 60 * 1000;
const MAX_PEDIDOS_POR_HORA = 3;
const MSG_LINK = 'Link inválido ou expirado.';
const MSG_SENHA = 'A senha precisa ter 8+ caracteres, com letra e número.';
export function senhaAceitavel(senha) {
    return senha.length >= 8 && senha.length <= 72 && /[A-Za-zÀ-ÿ]/.test(senha) && /\d/.test(senha);
}
export const hashToken = (token) => createHash('sha256').update(token).digest('hex');
let PasswordResetService = class PasswordResetService {
    repo;
    users;
    mail;
    config;
    constructor(repo, users, mail, config) {
        this.repo = repo;
        this.users = users;
        this.mail = mail;
        this.config = config;
    }
    async solicitar(id) {
        const email = id.trim();
        const conta = await this.users.findAccountByEmail(email);
        if (!conta)
            return;
        const recentes = await this.repo.count({
            where: { email: conta.email, criadoEm: MoreThan(new Date(Date.now() - VALIDADE_MS)) },
        });
        if (recentes >= MAX_PEDIDOS_POR_HORA)
            return;
        const token = randomBytes(32).toString('base64url');
        await this.repo.save(this.repo.create({
            email: conta.email,
            tipo: conta.tipo,
            tokenHash: hashToken(token),
            expiraEm: new Date(Date.now() + VALIDADE_MS),
            usadoEm: null,
        }));
        const base = (this.config.get('APP_URL') || '').replace(/\/+$/, '');
        await this.mail.enviarRecuperacaoSenha(conta.email, `${base}/#/redefinir-senha/${conta.tipo}?token=${token}`);
    }
    async redefinir(token, senha) {
        if (!senhaAceitavel(senha))
            throw new BadRequestException(MSG_SENHA);
        const registro = await this.repo.findOne({ where: { tokenHash: hashToken(token) } });
        if (!registro || registro.usadoEm || registro.expiraEm.getTime() < Date.now()) {
            throw new BadRequestException(MSG_LINK);
        }
        const senhaHash = await bcrypt.hash(senha, await bcrypt.genSalt());
        const alterou = await this.users.updatePassword(registro.tipo, registro.email, senhaHash);
        if (!alterou)
            throw new BadRequestException(MSG_LINK);
        const agora = new Date();
        registro.usadoEm = agora;
        await this.repo.save(registro);
        await this.repo.update({ email: registro.email, usadoEm: IsNull() }, { usadoEm: agora });
    }
};
PasswordResetService = __decorate([
    Injectable(),
    __param(0, InjectRepository(PasswordReset)),
    __metadata("design:paramtypes", [Repository,
        UsersService,
        MailService,
        ConfigService])
], PasswordResetService);
export { PasswordResetService };
//# sourceMappingURL=password-reset.service.js.map