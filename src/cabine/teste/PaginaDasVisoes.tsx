import { useState } from 'react'
import { cabineInicial, paineis } from '../../dados'
import { Cabine } from '../Cabine'
import { type Direcao, PrimeiraPessoa } from './PrimeiraPessoa'
import './visoes.css'

// Página provisória da fase 3: compara a visão plana com a primeira pessoa, só com ELECTRICAL.

type Visao = 'plana' | 'pessoa'

const electrical = paineis.filter((p) => p.id === 'electrical')
const controles = electrical.flatMap((p) => p.controles)

type Pedido = { id: string; desde: number }

export function PaginaDasVisoes() {
  const [visao, setVisao] = useState<Visao>('plana')
  const [direcao, setDirecao] = useState<Direcao>('principal')
  const [posicoes, setPosicoes] = useState(cabineInicial)
  const [pedido, setPedido] = useState<Pedido | null>(null)
  const [tempos, setTempos] = useState<Record<Visao, readonly number[]>>({ plana: [], pessoa: [] })
  /** Muda a cada busca, para a visão plana recomeçar sem painel ampliado. */
  const [rodada, setRodada] = useState(0)

  const pedir = (anterior?: string) => {
    const outros = controles.filter((c) => c.id !== anterior)
    const sorteado = outros[Math.floor(Math.random() * outros.length)]!
    setPedido({ id: sorteado.id, desde: performance.now() })
    setDirecao('principal')
    setRodada((r) => r + 1)
  }

  const mover = (controle: string, posicao: string) => {
    setPosicoes((p) => ({ ...p, [controle]: posicao }))
    if (controle !== pedido?.id) return
    const segundos = (performance.now() - pedido.desde) / 1000
    setTempos((t) => ({ ...t, [visao]: [...t[visao], segundos] }))
    pedir(controle)
  }

  const alternar = () => {
    setVisao(visao === 'plana' ? 'pessoa' : 'plana')
    setDirecao('principal')
    setPedido(null)
  }

  return (
    <main className="visoes">
      <header>
        <button type="button" onClick={alternar}>
          {visao === 'plana' ? 'Ver em primeira pessoa' : 'Ver em visão plana'}
        </button>
        <button type="button" onClick={() => (pedido ? setPedido(null) : pedir())}>
          {pedido ? 'Parar' : 'Medir'}
        </button>
        <strong data-testid="pedido" data-pedido={pedido?.id}>
          {pedido && `Acione ${controles.find((c) => c.id === pedido.id)?.nome}`}
        </strong>
        <span data-testid="tempo-plana">Plana: {resumir(tempos.plana)}</span>
        <span data-testid="tempo-pessoa">Primeira pessoa: {resumir(tempos.pessoa)}</span>
      </header>
      {visao === 'plana' ? (
        <div className="visoes-plana">
          <Cabine key={rodada} paineis={electrical} posicoes={posicoes} aoMover={mover} />
        </div>
      ) : (
        <PrimeiraPessoa
          paineis={electrical}
          vazios={paineis}
          posicoes={posicoes}
          aoMover={mover}
          direcao={direcao}
          aoOlhar={setDirecao}
        />
      )}
      <footer className="aviso">somente para estudo, não usar em voo</footer>
    </main>
  )
}

function resumir(tempos: readonly number[]): string {
  if (tempos.length === 0) return 'sem medida'
  const media = tempos.reduce((a, b) => a + b, 0) / tempos.length
  const quantos = tempos.length === 1 ? '1 controle' : `${tempos.length} controles`
  return `${media.toFixed(1).replace('.', ',')} s em média, ${quantos}`
}
