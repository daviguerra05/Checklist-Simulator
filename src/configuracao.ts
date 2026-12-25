import { useState } from 'react'

export type Configuracao = {
  /** Mostra a área e a chave antes de cada ação. */
  readonly destaque: boolean
  /** Abre a janela do sistema quando uma chave dele se move. */
  readonly sinoticos: boolean
  /** Segundos entre o fim de um item e o começo do próximo, na Demonstração. */
  readonly intervalo: number
}

export const INTERVALO_MAXIMO = 15
const PADRAO: Configuracao = { destaque: true, sinoticos: true, intervalo: 2 }
const CHAVE = 'configuracao-phenom-100'

/** Dado estragado ou de outra versão volta ao padrão, campo a campo. */
export function lerConfiguracao(guardado: string | null): Configuracao {
  let lido: Partial<Record<keyof Configuracao, unknown>> = {}
  try {
    const json: unknown = JSON.parse(guardado ?? '{}')
    if (json && typeof json === 'object') lido = json
  } catch {
    // Vale o padrão.
  }
  const { destaque, sinoticos, intervalo } = lido
  return {
    destaque: typeof destaque === 'boolean' ? destaque : PADRAO.destaque,
    sinoticos: typeof sinoticos === 'boolean' ? sinoticos : PADRAO.sinoticos,
    intervalo:
      typeof intervalo === 'number' && intervalo >= 0 && intervalo <= INTERVALO_MAXIMO
        ? intervalo
        : PADRAO.intervalo,
  }
}

export function useConfiguracao() {
  const [configuracao, setConfiguracao] = useState(() => {
    try {
      return lerConfiguracao(localStorage.getItem(CHAVE))
    } catch {
      return PADRAO
    }
  })
  const mudar = (parte: Partial<Configuracao>) => {
    const nova = { ...configuracao, ...parte }
    setConfiguracao(nova)
    try {
      localStorage.setItem(CHAVE, JSON.stringify(nova))
    } catch {
      // Sem armazenamento, a escolha só vale até fechar a página.
    }
  }
  return [configuracao, mudar] as const
}
