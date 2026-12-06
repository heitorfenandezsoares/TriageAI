import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { sendMail, createTransport } = vi.hoisted(() => {
  const sendMail = vi.fn();
  return { sendMail, createTransport: vi.fn(() => ({ sendMail })) };
});
vi.mock('nodemailer', () => ({ default: { createTransport }, createTransport }));

import { MailService } from './mail.service.js';

const cfg = (extra: Record<string, string> = {}) => {
  const base: Record<string, string> = {
    MAIL_HOST: 'smtp.hostinger.com',
    MAIL_PORT: '465',
    MAIL_USER: 'nao-responda@triageia.com',
    MAIL_PASSWORD: 'segredo',
    MAIL_FROM: 'TriageIA <nao-responda@triageia.com>',
    ...extra,
  };
  return { get: (k: string) => base[k] } as any;
};
const LINK = 'https://app.triageia.com/#/redefinir-senha/paciente?token=ABC123';

describe('MailService.enviarRecuperacaoSenha', () => {
  beforeEach(() => {
    sendMail.mockReset();
    createTransport.mockClear();
  });
  afterEach(() => vi.restoreAllMocks());

  it('envia com SMTP configurado e devolve true', async () => {
    sendMail.mockResolvedValue({});
    const ok = await new MailService(cfg()).enviarRecuperacaoSenha('a@b.com', LINK);
    expect(ok).toBe(true);
    expect(createTransport).toHaveBeenCalledWith({
      host: 'smtp.hostinger.com',
      port: 465,
      secure: true,
      auth: { user: 'nao-responda@triageia.com', pass: 'segredo' },
    });
    const msg = sendMail.mock.calls[0][0];
    expect(msg.to).toBe('a@b.com');
    expect(msg.from).toBe('TriageIA <nao-responda@triageia.com>');
    expect(msg.subject).toBe('Redefinição de senha — TriageAI');
    expect(msg.text).toContain(LINK);
    expect(msg.html).toContain(LINK);
  });

  it('usa secure=false fora da porta 465', async () => {
    sendMail.mockResolvedValue({});
    await new MailService(cfg({ MAIL_PORT: '587' })).enviarRecuperacaoSenha('a@b.com', LINK);
    expect(createTransport.mock.calls[0][0]).toMatchObject({ port: 587, secure: false });
  });

  it('sem configuração não envia e devolve false', async () => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const ok = await new MailService(cfg({ MAIL_HOST: '' })).enviarRecuperacaoSenha('a@b.com', LINK);
    expect(ok).toBe(false);
    expect(createTransport).not.toHaveBeenCalled();
  });

  it('falha do SMTP devolve false sem lançar e sem logar o link', async () => {
    sendMail.mockRejectedValue(new Error('SMTP down'));
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const ok = await new MailService(cfg()).enviarRecuperacaoSenha('a@b.com', LINK);
    expect(ok).toBe(false);
    const logado = JSON.stringify([...warn.mock.calls, ...error.mock.calls]);
    expect(logado).not.toContain('ABC123');
  });
});
