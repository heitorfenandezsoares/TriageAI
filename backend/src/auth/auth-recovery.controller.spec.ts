import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AuthController } from './auth.controller.js';

const montar = () => {
  const reset = { solicitar: vi.fn(async () => undefined), redefinir: vi.fn(async () => undefined) };
  return { reset, controller: new AuthController({} as any, reset as any) };
};

describe('AuthController.forgotPassword', () => {
  it.each([{}, { id: 5 }, { id: '   ' }, undefined])('recusa id inválido %j', (body) => {
    const { controller } = montar();
    expect(() => controller.forgotPassword(body as any)).toThrow(new BadRequestException('Informe o e-mail.'));
  });

  it('chama solicitar e devolve sempre a mesma mensagem', async () => {
    const { controller, reset } = montar();
    await expect(controller.forgotPassword({ id: 'a@b.com' })).resolves.toEqual({
      message: 'Se a conta existir, enviamos um link para o e-mail cadastrado.',
    });
    expect(reset.solicitar).toHaveBeenCalledWith('a@b.com');
  });

  it('falha interna do serviço não vira erro para o cliente', async () => {
    const { controller, reset } = montar();
    reset.solicitar.mockRejectedValue(new Error('db down'));
    await expect(controller.forgotPassword({ id: 'a@b.com' })).resolves.toEqual({
      message: 'Se a conta existir, enviamos um link para o e-mail cadastrado.',
    });
  });
});

describe('AuthController.resetPassword', () => {
  it('sem token: 400 genérico', () => {
    const { controller } = montar();
    expect(() => controller.resetPassword({ token: '', senha: 'abcdefg1' })).toThrow(
      new BadRequestException('Link inválido ou expirado.'),
    );
  });

  it('com token e senha chama redefinir', async () => {
    const { controller, reset } = montar();
    await expect(controller.resetPassword({ token: 'tok', senha: 'abcdefg1' })).resolves.toEqual({
      message: 'Senha atualizada com sucesso.',
    });
    expect(reset.redefinir).toHaveBeenCalledWith('tok', 'abcdefg1');
  });
});
