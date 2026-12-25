import { useLayoutEffect, useRef, useState } from 'react'
import type { Cabine } from '../motor/tipos'
import { type Telas, telasEnergizadas } from '../sistemas/eletrico'
import { ENERGIZACAO } from '../treino/demonstracao'

export type NomeDaTela = keyof Telas
export type FaseDaTela = 'apagada' | 'ligando' | 'ligada'
export type FasesDasTelas = Readonly<Record<NomeDaTela, FaseDaTela>>

const NOMES: readonly NomeDaTela[] = ['pfd1', 'mfd', 'pfd2']
const NENHUMA: Readonly<Record<NomeDaTela, boolean>> = { pfd1: false, mfd: false, pfd2: false }

/**
 * Tela que recebe energia passa pela inicialização. `origem` muda quando a cabine é trocada inteira,
 * no começo de um treino: aí as telas já aparecem como estariam.
 */
export function useEnergizacao(cabine: Cabine, origem: number) {
  const comEnergia = telasEnergizadas(cabine)
  const chave = NOMES.map((n) => Number(comEnergia[n])).join('')
  const [ligando, setLigando] = useState(NENHUMA)
  const antes = useRef({ chave, origem })
  const relogios = useRef<Partial<Record<NomeDaTela, ReturnType<typeof setTimeout>>>>({})

  const terminar = (tela: NomeDaTela) => {
    clearTimeout(relogios.current[tela])
    setLigando((l) => ({ ...l, [tela]: false }))
  }

  useLayoutEffect(() => {
    const passado = antes.current
    antes.current = { chave, origem }
    if (passado.origem !== origem) {
      NOMES.forEach(terminar)
      return
    }
    NOMES.forEach((tela, i) => {
      if (passado.chave[i] === chave[i]) return
      terminar(tela)
      if (chave[i] === '0') return
      setLigando((l) => ({ ...l, [tela]: true }))
      relogios.current[tela] = setTimeout(() => terminar(tela), ENERGIZACAO)
    })
  }, [chave, origem])

  const fase = (tela: NomeDaTela): FaseDaTela =>
    !comEnergia[tela] ? 'apagada' : ligando[tela] ? 'ligando' : 'ligada'
  const fases: FasesDasTelas = { pfd1: fase('pfd1'), mfd: fase('mfd'), pfd2: fase('pfd2') }
  return { fases, terminar }
}
