import { describe, expect, it, vi } from 'vitest';
import { UsersService } from './users.service.js';

const montar = () => {
  const users = { findOne: vi.fn(), update: vi.fn() };
  const profs = { findOne: vi.fn(), update: vi.fn() };
  return { users, profs, service: new UsersService(users as any, profs as any) };
};

describe('UsersService.findAccountByEmail', () => {
  it('prefere profissional quando existe nas duas tabelas', async () => {
    const { users, profs, service } = montar();
    profs.findOne.mockResolvedValue({ email: 'a@b.com' });
    users.findOne.mockResolvedValue({ email: 'a@b.com' });
    await expect(service.findAccountByEmail('a@b.com')).resolves.toEqual({ tipo: 'profissional', email: 'a@b.com' });
  });

  it('retorna paciente quando só existe em users', async () => {
    const { users, profs, service } = montar();
    profs.findOne.mockResolvedValue(null);
    users.findOne.mockResolvedValue({ email: 'a@b.com' });
    await expect(service.findAccountByEmail('a@b.com')).resolves.toEqual({ tipo: 'paciente', email: 'a@b.com' });
  });

  it('retorna null quando não existe', async () => {
    const { users, profs, service } = montar();
    profs.findOne.mockResolvedValue(null);
    users.findOne.mockResolvedValue(null);
    await expect(service.findAccountByEmail('x@y.com')).resolves.toBeNull();
  });
});

describe('UsersService.updatePassword', () => {
  it('atualiza a tabela de profissionais e devolve true quando alterou', async () => {
    const { users, profs, service } = montar();
    profs.update.mockResolvedValue({ affected: 1 });
    await expect(service.updatePassword('profissional', 'a@b.com', 'HASH')).resolves.toBe(true);
    expect(profs.update).toHaveBeenCalledWith({ email: 'a@b.com' }, { senhaHash: 'HASH' });
    expect(users.update).not.toHaveBeenCalled();
  });

  it('atualiza a tabela de pacientes e devolve false quando nenhuma linha mudou', async () => {
    const { users, service } = montar();
    users.update.mockResolvedValue({ affected: 0 });
    await expect(service.updatePassword('paciente', 'a@b.com', 'HASH')).resolves.toBe(false);
    expect(users.update).toHaveBeenCalledWith({ email: 'a@b.com' }, { senhaHash: 'HASH' });
  });
});
