import type { MouseEvent } from 'react'
import type { Treinavel } from '../dados'
import type { Prova } from './prova'
import type { Treino } from './sessao'
import './treino.css'
import type { Reproducao } from './useReproducao'

export type Modo = 'demonstracao' | 'leitura' | 'scan' | 'motivo'

const GRUPOS: Record<Treinavel['tipo'], string> = {
  etapa: 'Etapas normais',
  procedimento: 'Procedimentos',
  emergencia: 'Emergências, só itens de memória',
}

const MODOS: Record<Modo, { nome: string; como: string; semMfd?: string }> = {
  demonstracao: { nome: 'Demonstração', como: 'A cabine executa a etapa, e você só observa.' },
  leitura: {
    nome: 'Ler e fazer',
    como: 'Leia o item no MFD, acione a chave e marque com ENT.',
    semMfd: 'A faixa mostra o momento do voo, as chamadas e a próxima ação. Você executa tudo.',
  },
  scan: {
    nome: 'Scan flow',
    como: 'Faça tudo de memória, na ordem. Chave já certa: clique no nome. Depois confira com CHKLIST.',
    semMfd: 'Faça tudo de memória, na ordem. Chave já certa: clique no nome.',
  },
  motivo: { nome: 'Motivo', como: 'Responda por que cada item existe.' },
}

type Props = {
  treinaveis: readonly Treinavel[]
  indice: number
  aoEscolherEtapa: (indice: number) => void
  modo: Modo
  aoEscolherModo: (modo: Modo) => void
  treino: Treino | null
  prova: Prova | null
  demo: Reproducao
  aoComecar: () => void
  aoComecarProva: () => void
  aoTerminar: () => void
  aoDesistir: () => void
}

/** Solta o foco depois do clique: Enter tem de voltar a ser a tecla ENT do MFD. */
const soltar = (acao: () => void) => (e: MouseEvent<HTMLButtonElement>) => {
  e.currentTarget.blur()
  acao()
}

export function BarraDeTreino(props: Props) {
  const { treinaveis, indice, modo, treino, prova, demo } = props
  if (prova && treino) return <Situacao {...props} prova={prova} treino={treino} />

  const ocupado = !!treino || !!demo.quadro
  const semMfd = treinaveis[indice]?.tipo !== 'etapa'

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
          {(Object.keys(GRUPOS) as Treinavel['tipo'][]).map((grupo) => (
            <optgroup key={grupo} label={GRUPOS[grupo]}>
              {treinaveis.map((t, i) =>
                t.tipo === grupo ? (
                  <option key={t.id} value={i}>
                    {t.nome}
                  </option>
                ) : null,
              )}
            </optgroup>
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
          {demo.quadro ? 'Sair' : treino ? 'Terminar' : 'Começar'}
        </button>
        {!ocupado && (
          <button type="button" onClick={soltar(props.aoComecarProva)}>
            Prova
          </button>
        )}
      </div>
      <div className="treino-linha" hidden={semMfd && !!treino}>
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
          <p>{semMfd ? (MODOS[modo].semMfd ?? MODOS[modo].como) : MODOS[modo].como}</p>
        )}
      </div>
    </section>
  )
}

/** Durante a prova, só a situação e o botão de seguir: sem modo, sem ajuda e sem resultado parcial. */
function Situacao({ prova, treino, aoTerminar, aoDesistir }: Props & { prova: Prova; treino: Treino }) {
  const ultima = prova.prestadas.length === prova.fila.length - 1
  return (
    <section className="treino" aria-label="Prova">
      <div className="treino-linha">
        <span>
          Situação {prova.prestadas.length + 1} de {prova.fila.length}
        </span>
        <strong data-testid="situacao">{treino.etapa.nome}</strong>
        <button type="button" className="principal" onClick={soltar(aoTerminar)}>
          {ultima ? 'Terminar a prova' : 'Próxima situação'}
        </button>
        <button type="button" onClick={soltar(aoDesistir)}>
          Desistir
        </button>
      </div>
    </section>
  )
}
