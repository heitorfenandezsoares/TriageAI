// Limites realistas para idade e peso informados no chat de pré-triagem.
// Valores fora disso são quase sempre erro de digitação (ex.: "1000 anos", "400 kg").
export const IDADE_MAX = 120
export const PESO_MIN = 0.5
export const PESO_MAX = 300

export type ResultadoValidacao =
  | { ok: true; texto: string }
  | { ok: false; mensagem: string }

const semAcento = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Aceita "32", "32 anos"... e devolve o texto padronizado ("32 anos"). */
export function validarIdade(entrada: string): ResultadoValidacao {
  const erro = (mensagem: string): ResultadoValidacao => ({ ok: false, mensagem })
  const texto = entrada.trim()
  const m = texto.match(/\d+/)
  if (!m) return erro('Não entendi a idade. Digite apenas números, por exemplo: 32.')
  if (/-\s*\d/.test(texto)) return erro(`Idade inválida. Informe um valor entre 0 e ${IDADE_MAX} anos.`)
  const n = parseInt(m[0], 10)
  if (n > IDADE_MAX) return erro(`Idade inválida. Informe um valor entre 0 e ${IDADE_MAX} anos.`)
  return { ok: true, texto: `${n} anos` }
}

/** Aceita "72", "72,5 kg", "Até 45 kg", "105+ kg" e "Não sei informar". */
export function validarPeso(entrada: string): ResultadoValidacao {
  const erro = (mensagem: string): ResultadoValidacao => ({ ok: false, mensagem })
  const texto = entrada.trim()
  const norm = semAcento(texto)
  if (/nao sei|informar/.test(norm)) return { ok: true, texto: 'Não sei informar' }

  const m = texto.match(/\d+(?:[.,]\d+)?/)
  if (!m) return erro('Não entendi o peso. Digite apenas números em kg, por exemplo: 72.')
  const limites = `Peso inválido. Informe um valor entre ${String(PESO_MIN).replace('.', ',')} e ${PESO_MAX} kg.`
  if (/-\s*\d/.test(texto)) return erro(limites)
  const n = parseFloat(m[0].replace(',', '.'))
  if (n < PESO_MIN || n > PESO_MAX) return erro(limites)
  return { ok: true, texto: `${n}${/\+/.test(texto) ? '+' : ''} kg` }
}
