import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Cabine } from '../motor/tipos'
import { mudou } from './sistemas'

export type Mudanca = {
  readonly controle: string
  readonly posicao: string
  /** Cabine de antes do gesto, para mostrar o que mudou. */
  readonly antes: Cabine
}

/** Tempo de leitura. Na Demonstração, a janela fica até o item seguinte. */
const NA_TELA = 14_000

/**
 * Guarda a última chave de sistema que se moveu. `origem` muda quando a cabine é trocada inteira;
 * `item` é o item da Demonstração, ou null fora dela.
 */
export function useSistema(cabine: Cabine, origem: number, item: number | null) {
  const [mudanca, setMudanca] = useState<Mudanca | null>(null)
  const passado = useRef({ cabine, origem, item })

  useLayoutEffect(() => {
    const antes = passado.current
    passado.current = { cabine, origem, item }
    if (antes.origem !== origem || antes.item !== item) setMudanca(null)
    if (antes.origem !== origem || antes.cabine === cabine) return
    const controle = mudou(antes.cabine, cabine)
    if (controle) setMudanca({ controle, posicao: cabine[controle]!, antes: antes.cabine })
  }, [cabine, origem, item])

  useEffect(() => {
    if (!mudanca || item !== null) return
    const relogio = setTimeout(() => setMudanca(null), NA_TELA)
    return () => clearTimeout(relogio)
  }, [mudanca, item])

  return { mudanca, fechar: () => setMudanca(null) }
}
