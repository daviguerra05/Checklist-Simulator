export type ModoMedido = 'leitura' | 'scan' | 'motivo'

export type Resultado = {
  readonly quando: string
  readonly erros: number
  readonly total: number
  readonly segundos: number
}

const CHAVE = 'treino-phenom-100'
const LIMITE = 20

type Tudo = Record<string, readonly Resultado[]>

function abrir(): Tudo {
  try {
    const guardado: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '{}')
    return guardado && typeof guardado === 'object' ? (guardado as Tudo) : {}
  } catch {
    // Navegador sem armazenamento ou dado estragado: o treino segue, só sem comparação.
    return {}
  }
}

export function anteriores(etapa: string, modo: ModoMedido): readonly Resultado[] {
  const lista = abrir()[`${etapa}/${modo}`]
  return Array.isArray(lista) ? lista : []
}

export function guardar(etapa: string, modo: ModoMedido, resultado: Resultado): void {
  const lista = [...anteriores(etapa, modo), resultado].slice(-LIMITE)
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ ...abrir(), [`${etapa}/${modo}`]: lista }))
  } catch {
    // Sem armazenamento, o resultado só não fica para a próxima vez.
  }
}
