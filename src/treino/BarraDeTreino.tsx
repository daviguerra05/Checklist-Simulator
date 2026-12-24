import type { MouseEvent } from 'react'
import './treino.css'
import type { Reproducao } from './useReproducao'

export type Modo = 'demonstracao' | 'leitura' | 'scan' | 'motivo'

const MODOS: Record<Modo, { nome: string; como: string }> = {
  demonstracao: { nome: 'Demonstração', como: 'A cabine executa a etapa, e você só observa.' },
  leitura: {
    nome: 'Ler e fazer',
    como: 'Leia o item no MFD, acione a chave e marque com ENT.',
  },
  scan: {
    nome: 'Scan flow',
    como: 'Faça tudo de memória, na ordem. Chave já certa: clique no nome. Depois confira com CHKLIST.',
  },
  motivo: { nome: 'Motivo', como: 'Responda por que cada item existe.' },
}

type Props = {
  etapas: readonly { id: string; nome: string }[]
  indice: number
  aoEscolherEtapa: (indice: number) => void
  modo: Modo
  aoEscolherModo: (modo: Modo) => void
  treinando: boolean
  demo: Reproducao
  aoComecar: () => void
  aoTerminar: () => void
}

/** Solta o foco depois do clique: Enter tem de voltar a ser a tecla ENT do MFD. */
const soltar = (acao: () => void) => (e: MouseEvent<HTMLButtonElement>) => {
  e.currentTarget.blur()
  acao()
}

export function BarraDeTreino(props: Props) {
  const { etapas, indice, modo, treinando, demo } = props
  const ocupado = treinando || !!demo.quadro

  return (
    <section className="treino" aria-label="Treino">
      <div className="treino-linha">
        <select
          aria-label="Etapa"
          value={indice}
          onChange={(e) => {
            e.currentTarget.blur()
            props.aoEscolherEtapa(Number(e.currentTarget.value))
          }}
        >
          {etapas.map((e, i) => (
            <option key={e.id} value={i}>
              {e.nome}
            </option>
          ))}
        </select>
        <div className="modos" role="group" aria-label="Modo">
          {(Object.keys(MODOS) as Modo[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={m === modo}
              onClick={soltar(() => props.aoEscolherModo(m))}
            >
              {MODOS[m].nome}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="principal"
          onClick={soltar(ocupado ? props.aoTerminar : props.aoComecar)}
        >
          {demo.quadro ? 'Sair' : treinando ? 'Terminar' : 'Começar'}
        </button>
      </div>
      <div className="treino-linha">
        {demo.quadro ? (
          <>
            <button type="button" onClick={soltar(() => demo.pular(-1))}>
              Item anterior
            </button>
            <button type="button" onClick={soltar(demo.alternar)}>
              {demo.tocando ? 'Pausar' : 'Continuar'}
            </button>
            <button type="button" onClick={soltar(() => demo.pular(1))}>
              Próximo item
            </button>
          </>
        ) : (
          <p>{MODOS[modo].como}</p>
        )}
      </div>
    </section>
  )
}
