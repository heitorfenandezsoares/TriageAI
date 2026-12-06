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

/** Mesma regra do cadastro: 8–72 caracteres, ao menos uma letra e um número. */
export function senhaAceitavel(senha: string): boolean {
  return senha.length >= 8 && senha.length <= 72 && /[A-Za-zÀ-ÿ]/.test(senha) && /\d/.test(senha);
}

export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

@Injectable()
export class PasswordResetService {
  constructor(
    @InjectRepository(PasswordReset) private repo: Repository<PasswordReset>,
    private users: UsersService,
    private mail: MailService,
    private config: ConfigService,
  ) {}

  /** Nunca revela se a conta existe: não lança por conta inexistente, limite ou falha de e-mail. */
  async solicitar(id: string): Promise<void> {
    const email = id.trim();
    const conta = await this.users.findAccountByEmail(email);
    if (!conta) return;

    const recentes = await this.repo.count({
      where: { email: conta.email, criadoEm: MoreThan(new Date(Date.now() - VALIDADE_MS)) },
    });
    if (recentes >= MAX_PEDIDOS_POR_HORA) return;

    const token = randomBytes(32).toString('base64url');
    await this.repo.save(
      this.repo.create({
        email: conta.email,
        tipo: conta.tipo,
        tokenHash: hashToken(token),
        expiraEm: new Date(Date.now() + VALIDADE_MS),
        usadoEm: null,
      }),
    );
    const base = (this.config.get<string>('APP_URL') || '').replace(/\/+$/, '');
    await this.mail.enviarRecuperacaoSenha(conta.email, `${base}/#/redefinir-senha/${conta.tipo}?token=${token}`);
  }

  async redefinir(token: string, senha: string): Promise<void> {
    if (!senhaAceitavel(senha)) throw new BadRequestException(MSG_SENHA);

    const registro = await this.repo.findOne({ where: { tokenHash: hashToken(token) } });
    if (!registro || registro.usadoEm || registro.expiraEm.getTime() < Date.now()) {
      throw new BadRequestException(MSG_LINK);
    }

    const senhaHash = await bcrypt.hash(senha, await bcrypt.genSalt());
    const alterou = await this.users.updatePassword(registro.tipo, registro.email, senhaHash);
    if (!alterou) throw new BadRequestException(MSG_LINK);

    const agora = new Date();
    registro.usadoEm = agora;
    await this.repo.save(registro);
    await this.repo.update({ email: registro.email, usadoEm: IsNull() }, { usadoEm: agora });
  }
}
