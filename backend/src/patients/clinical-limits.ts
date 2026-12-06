import { BadRequestException } from '@nestjs/common';

// Mesmos limites do frontend (frontend/src/dados/validacaoClinica.ts).
export const IDADE_MAX = 120;
export const PESO_MIN = 0.5;
export const PESO_MAX = 300;

const ausente = (v: unknown) => v === undefined || v === null || v === '';

/** Extrai o primeiro número de um texto ("72,5 kg" -> 72.5); undefined se não houver ou for negativo. */
function numeroDe(v: unknown): number | undefined {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : undefined;
  if (typeof v !== 'string') return undefined;
  const m = v.match(/\d+(?:[.,]\d+)?/);
  if (!m || /-\s*\d/.test(v)) return undefined;
  return parseFloat(m[0].replace(',', '.'));
}

/** Idade é opcional; quando informada precisa estar entre 0 e IDADE_MAX anos. */
export function idadeValida(v: unknown): boolean {
  if (ausente(v)) return true;
  const n = numeroDe(v);
  return n !== undefined && n <= IDADE_MAX;
}

/** Peso é opcional; aceita "Não sei informar"; quando numérico precisa estar entre PESO_MIN e PESO_MAX kg. */
export function pesoValido(v: unknown): boolean {
  if (ausente(v)) return true;
  if (typeof v === 'string' && /n.o sei|informar/i.test(v)) return true;
  const n = numeroDe(v);
  return n !== undefined && n >= PESO_MIN && n <= PESO_MAX;
}

export function validarIdadePeso(dados: { idade?: unknown; peso?: unknown }): void {
  if (!idadeValida(dados.idade)) {
    throw new BadRequestException(`Idade inválida: informe um valor entre 0 e ${IDADE_MAX} anos.`);
  }
  if (!pesoValido(dados.peso)) {
    throw new BadRequestException(`Peso inválido: informe um valor entre 0,5 e ${PESO_MAX} kg.`);
  }
}
