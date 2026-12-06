import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { IDADE_MAX, PESO_MAX, idadeValida, pesoValido, validarIdadePeso } from './clinical-limits.js';
import { PatientsService } from './patients.service.js';

describe('idadeValida', () => {
  it.each(['32 anos', 32, '0', 0, `${IDADE_MAX} anos`, undefined, null, ''])('aceita %j', (v) => {
    expect(idadeValida(v)).toBe(true);
  });

  it.each(['1000 anos', 1000, IDADE_MAX + 1, -5, '-5', 'abc', 'febre alta', Number.NaN, {}])('recusa %j', (v) => {
    expect(idadeValida(v)).toBe(false);
  });
});

describe('pesoValido', () => {
  it.each(['72 kg', '72,5 kg', '72.5', 'Não sei informar', '105+ kg', 'Até 45 kg', PESO_MAX, `${PESO_MAX} kg`, 0.5, undefined, null, ''])(
    'aceita %j',
    (v) => {
      expect(pesoValido(v)).toBe(true);
    },
  );

  it.each(['400 kg', 400, PESO_MAX + 1, 0, 0.2, '0,2 kg', '-70', -70, 'muito', Number.NaN, {}])('recusa %j', (v) => {
    expect(pesoValido(v)).toBe(false);
  });
});

describe('validarIdadePeso', () => {
  it('não lança para valores válidos ou ausentes', () => {
    expect(() => validarIdadePeso({ idade: '30 anos', peso: '70 kg' })).not.toThrow();
    expect(() => validarIdadePeso({})).not.toThrow();
  });

  it('lança BadRequestException citando o limite de idade', () => {
    expect(() => validarIdadePeso({ idade: '1000 anos' })).toThrow(BadRequestException);
    expect(() => validarIdadePeso({ idade: '1000 anos' })).toThrow(String(IDADE_MAX));
  });

  it('lança BadRequestException citando o limite de peso', () => {
    expect(() => validarIdadePeso({ peso: '400 kg' })).toThrow(BadRequestException);
    expect(() => validarIdadePeso({ peso: '400 kg' })).toThrow(String(PESO_MAX));
  });
});

describe('PatientsService com idade/peso fora do limite', () => {
  const montar = () => {
    const patientRepo = { create: vi.fn((x: any) => x), save: vi.fn(async (x: any) => x), update: vi.fn(), findOne: vi.fn() };
    const preTriageRepo = { create: vi.fn((x: any) => x), save: vi.fn(async (x: any) => x) };
    return { patientRepo, preTriageRepo, service: new PatientsService(patientRepo as any, preTriageRepo as any) };
  };

  it('createPreTriage recusa idade 1000 e não salva', async () => {
    const { service, preTriageRepo } = montar();
    await expect(service.createPreTriage({ idade: '1000 anos', peso: '70 kg' })).rejects.toBeInstanceOf(BadRequestException);
    expect(preTriageRepo.save).not.toHaveBeenCalled();
  });

  it('createPreTriage recusa peso 400 kg e não salva', async () => {
    const { service, preTriageRepo } = montar();
    await expect(service.createPreTriage({ idade: '30 anos', peso: '400 kg' })).rejects.toBeInstanceOf(BadRequestException);
    expect(preTriageRepo.save).not.toHaveBeenCalled();
  });

  it('createPreTriage aceita dados válidos', async () => {
    const { service, preTriageRepo } = montar();
    await service.createPreTriage({ idade: '30 anos', peso: '70 kg', queixa: 'dor' });
    expect(preTriageRepo.save).toHaveBeenCalledTimes(1);
  });

  it('create (fila) recusa idade 1000; update sem idade passa', async () => {
    const { service, patientRepo } = montar();
    await expect(service.create({ idade: 1000 } as any)).rejects.toBeInstanceOf(BadRequestException);
    expect(patientRepo.save).not.toHaveBeenCalled();
    patientRepo.findOne.mockResolvedValue({ id: 1 });
    await expect(service.update(1, { nivel: 'verde' } as any)).resolves.toBeTruthy();
    await expect(service.update(1, { idade: 500 } as any)).rejects.toBeInstanceOf(BadRequestException);
  });
});
