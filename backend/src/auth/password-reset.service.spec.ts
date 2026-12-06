import { BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { describe, expect, it, vi } from 'vitest';
import { PasswordResetService, hashToken, senhaAceitavel } from './password-reset.service.js';

const APP_URL = 'https://app.triageia.com';

const montar = (opts: { conta?: any; enviou?: boolean; recentes?: number; registro?: any } = {}) => {
  const repo = {
    create: vi.fn((x: any) => x),
    save: vi.fn(async (x: any) => x),
    count: vi.fn(async () => opts.recentes ?? 0),
    findOne: vi.fn(async () => opts.registro ?? null),
    update: vi.fn(async () => ({ affected: 1 })),
  };
  const users = {
    findAccountByEmail: vi.fn(async () => (opts.conta === undefined ? { tipo: 'paciente', email: 'a@b.com' } : opts.conta)),
    updatePassword: vi.fn(async () => true),
  };
  const mail = { enviarRecuperacaoSenha: vi.fn(async () => opts.enviou ?? true) };
  const config = { get: (k: string) => (k === 'APP_URL' ? APP_URL : undefined) };
  const service = new PasswordResetService(repo as any, users as any, mail as any, config as any);
  return { repo, users, mail, service };
};

const tokenDoLink = (link: string) => new URL(link.replace('/#/', '/')).searchParams.get('token')!;

describe('senhaAceitavel', () => {
  it('aceita 8+ com letra e número', () => expect(senhaAceitavel('abcdefg1')).toBe(true));
  it.each(['abcdefgh', '12345678', 'abc1', 'a1'.repeat(37)])('recusa %j', (s) => {
    expect(senhaAceitavel(s)).toBe(false);
  });
});

describe('PasswordResetService.solicitar', () => {
  it('conta existente: guarda só o hash, validade 1h e envia o link', async () => {
    const { service, repo, mail } = montar();
    const antes = Date.now();
    await service.solicitar('a@b.com');
    const salvo = repo.save.mock.calls[0][0];
    expect(salvo.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(salvo.tipo).toBe('paciente');
    expect(salvo.email).toBe('a@b.com');
    expect(salvo.expiraEm.getTime()).toBeGreaterThanOrEqual(antes + 3600_000 - 1000);
    expect(salvo.expiraEm.getTime()).toBeLessThanOrEqual(Date.now() + 3600_000 + 1000);
    const [para, link] = mail.enviarRecuperacaoSenha.mock.calls[0] as unknown as [string, string];
    expect(para).toBe('a@b.com');
    expect(link.startsWith(`${APP_URL}/#/redefinir-senha/paciente?token=`)).toBe(true);
    const token = tokenDoLink(link);
    expect(token).not.toBe(salvo.tokenHash);
    expect(hashToken(token)).toBe(salvo.tokenHash);
  });

  it('profissional gera link do modo profissional', async () => {
    const { service, mail } = montar({ conta: { tipo: 'profissional', email: 'e@h.com' } });
    await service.solicitar('e@h.com');
    expect((mail.enviarRecuperacaoSenha.mock.calls[0] as any)[1]).toContain('/redefinir-senha/profissional?token=');
  });

  it('conta inexistente: não salva, não envia, não lança', async () => {
    const { service, repo, mail } = montar({ conta: null });
    await expect(service.solicitar('x@y.com')).resolves.toBeUndefined();
    expect(repo.save).not.toHaveBeenCalled();
    expect(mail.enviarRecuperacaoSenha).not.toHaveBeenCalled();
  });

  it('já houve 3 pedidos na última hora: não salva nem envia', async () => {
    const { service, repo, mail } = montar({ recentes: 3 });
    await service.solicitar('a@b.com');
    expect(repo.save).not.toHaveBeenCalled();
    expect(mail.enviarRecuperacaoSenha).not.toHaveBeenCalled();
  });

  it('falha no envio de e-mail não lança', async () => {
    const { service } = montar({ enviou: false });
    await expect(service.solicitar('a@b.com')).resolves.toBeUndefined();
  });

  it('usa o e-mail sem espaços nas pontas', async () => {
    const { service, users } = montar();
    await service.solicitar('  a@b.com ');
    expect(users.findAccountByEmail).toHaveBeenCalledWith('a@b.com');
  });
});

describe('PasswordResetService.redefinir', () => {
  const registro = (extra: any = {}) => ({
    id: 'r1', email: 'a@b.com', tipo: 'paciente', tokenHash: hashToken('tok'),
    expiraEm: new Date(Date.now() + 60_000), usadoEm: null, ...extra,
  });

  it('válido: troca a senha com bcrypt, marca usado e invalida os outros', async () => {
    const { service, users, repo } = montar({ registro: registro() });
    await service.redefinir('tok', 'novaSenha1');
    const [tipo, email, hash] = users.updatePassword.mock.calls[0] as unknown as [string, string, string];
    expect([tipo, email]).toEqual(['paciente', 'a@b.com']);
    expect(await bcrypt.compare('novaSenha1', hash)).toBe(true);
    expect(repo.update).toHaveBeenCalled();
    expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ id: 'r1', usadoEm: expect.any(Date) }));
  });

  it.each([
    ['inexistente', undefined],
    ['expirado', registro({ expiraEm: new Date(Date.now() - 1000) })],
    ['já usado', registro({ usadoEm: new Date() })],
  ])('token %s: 400 genérico e não troca a senha', async (_n, reg) => {
    const { service, users } = montar({ registro: reg });
    await expect(service.redefinir('tok', 'novaSenha1')).rejects.toThrow(new BadRequestException('Link inválido ou expirado.'));
    expect(users.updatePassword).not.toHaveBeenCalled();
  });

  it('senha fraca: 400 da regra e o token não é consumido', async () => {
    const { service, users, repo } = montar({ registro: registro() });
    await expect(service.redefinir('tok', 'abc')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.redefinir('tok', 'abc')).rejects.toThrow('A senha precisa ter 8+ caracteres, com letra e número.');
    expect(users.updatePassword).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
  });
});
