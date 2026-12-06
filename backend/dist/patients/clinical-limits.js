import { BadRequestException } from '@nestjs/common';
export const IDADE_MAX = 120;
export const PESO_MIN = 0.5;
export const PESO_MAX = 300;
const ausente = (v) => v === undefined || v === null || v === '';
function numeroDe(v) {
    if (typeof v === 'number')
        return Number.isFinite(v) && v >= 0 ? v : undefined;
    if (typeof v !== 'string')
        return undefined;
    const m = v.match(/\d+(?:[.,]\d+)?/);
    if (!m || /-\s*\d/.test(v))
        return undefined;
    return parseFloat(m[0].replace(',', '.'));
}
export function idadeValida(v) {
    if (ausente(v))
        return true;
    const n = numeroDe(v);
    return n !== undefined && n <= IDADE_MAX;
}
export function pesoValido(v) {
    if (ausente(v))
        return true;
    if (typeof v === 'string' && /n.o sei|informar/i.test(v))
        return true;
    const n = numeroDe(v);
    return n !== undefined && n >= PESO_MIN && n <= PESO_MAX;
}
export function validarIdadePeso(dados) {
    if (!idadeValida(dados.idade)) {
        throw new BadRequestException(`Idade inválida: informe um valor entre 0 e ${IDADE_MAX} anos.`);
    }
    if (!pesoValido(dados.peso)) {
        throw new BadRequestException(`Peso inválido: informe um valor entre 0,5 e ${PESO_MAX} kg.`);
    }
}
//# sourceMappingURL=clinical-limits.js.map