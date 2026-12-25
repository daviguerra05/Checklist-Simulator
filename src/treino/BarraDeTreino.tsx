import type { MouseEvent } from 'react'
import { GRUPOS_DE_TREINO, type Treinavel } from '../dados'
import type { Prova } from './prova'
import type { Treino } from './sessao'
import { BuscaCas } from './BuscaCas'
import './treino.css'
import type { Reproducao } from './useReproducao'

export type Modo = 'demonstracao' | 'leitura' | 'scan' | 'motivo'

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
  /** Motor ou lado sorteado no treino ou na Demonstração. */
  afetado: 1 | 2 | null
  /** Onde fica a próxima ação, com o destaque ligado. */
  onde: string | null
  prova: Prova | null
  demo: Reproducao
  aoComecar: () => void
  aoComecarProva: () => void
  aoTerminar: () => void
  aoDesistir: () => void
  aoAbrirCas: (checklist: string) => void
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
  const escolhido = treinaveis[indice]
  const semMfd = escolhido?.tipo !== 'etapa'
  const soTexto = !escolhido?.linhas.some((l) => l.tipo === 'item')
  const comDecisao = !semMfd && escolhido?.linhas.some((l) => l.tipo === 'decisao')
  const como = soTexto
    ? 'Este checklist é só texto: leia no MFD.'
    : semMfd
      ? (MODOS[modo].semMfd ?? MODOS[modo].como)
      : MODOS[modo].como
  const lado = props.afetado && ocupado ? <b className="afetado">Lado afetado: {props.afetado}</b> : null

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
          {GRUPOS_DE_TREINO.map((grupo) => (
            <optgroup key={grupo} label={grupo}>
              {treinaveis.map((t, i) =>
                t.grupo === grupo ? (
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
          disabled={soTexto && !ocupado}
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
            {lado}
          </>
        ) : (
          <>
            {lado}
            <p data-testid="como">
              {props.onde ? `Agora: ${props.onde}` : como}
              {comDecisao && !props.onde && ' O treino segue o caminho com mais itens.'}
            </p>
            {!treino && <BuscaCas aoAbrir={props.aoAbrirCas} />}
          </>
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
