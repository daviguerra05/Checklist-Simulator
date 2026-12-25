import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react'
import type { LinhaCadastrada } from '../../conteudo/esquema'
import type { LinhaVista, Visao } from '../motor/tipos'
import { Sinotico } from './Sinotico'
import { aproximar } from './rolagem'
import type { TeclaDaTela } from './teclas'

type Props = {
  visao: Visao<LinhaCadastrada>
  teclas: readonly (TeclaDaTela | null)[]
  /** O que cobre a tela inteira enquanto ela liga. */
  coberta?: ReactNode
}

export function Tela({ visao, teclas, coberta }: Props) {
  return (
    <div className="tela">
      {coberta}
      <div className="tela-titulo">{visao.sinotico ? `SYSTEM - ${visao.sinotico}` : visao.pagina && '✓LST - CHECKLIST'}</div>
      <div className="tela-corpo">
        {visao.pagina && <Pagina pagina={visao.pagina} />}
        {visao.sinotico && <Sinotico qual={visao.sinotico} />}
      </div>
      <div className="tela-teclas">
        {teclas.map((t, i) => (
          <span key={i} data-apagada={t?.apagada}>
            {t?.rotulo}
          </span>
        ))}
      </div>
    </div>
  )
}

function Pagina({ pagina }: { pagina: NonNullable<Visao<LinhaCadastrada>['pagina']> }) {
  const { grupo, checklist, linhas, mensagem, fim } = pagina
  const lista = useRef<HTMLUListElement>(null)
  const blocos = arrumar(linhas.map((l) => l.linha))

  const selecionada = fim.selecionado ? 'fim' : linhas.findIndex((l) => l.selecionada)

  // Em checklist mais longo que a tela, a lista acompanha o cursor.
  useEffect(() => {
    if (lista.current) aproximar(lista.current)
  }, [selecionada])
  return (
    <section className="checklist" data-testid="pagina-checklist">
      <header>
        <div>
          GROUP{' '}
          <b data-testid="campo-grupo" data-selecionado={grupo.selecionado}>
            {grupo.nome}
          </b>
        </div>
        <div>
          CHECKLIST{' '}
          <b data-testid="campo-checklist" data-selecionado={checklist.selecionado}>
            {checklist.nome}
          </b>
        </div>
      </header>
      {/* A chave faz cada checklist abrir do começo. */}
      <ul key={checklist.nome} ref={lista} data-testid="lista" data-fim={fim.selecionado}>
        {linhas.map((vista, i) => (
          <LinhaDaTela key={i} vista={vista} {...blocos[i]!} />
        ))}
      </ul>
      <footer>
        <span data-testid="mensagem" data-cor={mensagem?.cor}>
          {mensagem?.texto}
        </span>
        <span className="fim" data-testid="fim" data-selecionada={fim.selecionado}>
          {fim.texto}
        </span>
      </footer>
    </section>
  )
}

type Bloco = {
  /** Quantos "If Yes" estão abertos em volta da linha. */
  readonly recuo: number
  /** Aqui começa o caminho do No, depois de o do Yes ter terminado em END. */
  readonly seNao: boolean
}

/** Desfaz as setas do QRH em texto corrido: If Yes recuado e If No em seguida (guia Garmin, p. 606). */
function arrumar(linhas: readonly LinhaCadastrada[]): readonly Bloco[] {
  const decisoes = linhas.flatMap((l, i) => (l.tipo === 'decisao' ? [{ i, destino: l.destino }] : []))
  return linhas.map((_, i) => ({
    recuo: decisoes.filter((d) => d.i < i && i < d.destino).length,
    seNao: linhas[i - 1]?.tipo === 'fim' && decisoes.some((d) => d.destino === i),
  }))
}

function LinhaDaTela({ vista, recuo, seNao }: { vista: LinhaVista<LinhaCadastrada> } & Bloco) {
  const { linha, marcada, selecionada, cor } = vista

  const recuado = { '--recuo': recuo } as CSSProperties
  const no = seNao && (
    <li className="texto" data-cor="branco" style={recuado}>
      If No:
    </li>
  )

  if (linha.tipo !== 'item') {
    return (
      <>
        {no}
        <li className={CLASSE[linha.tipo]} data-cor={cor} style={recuado}>
          {linha.tipo === 'tabela' ? <Tabela {...linha} /> : linha.texto}
          {linha.tipo === 'decisao' && <span className="se-sim">If Yes:</span>}
        </li>
      </>
    )
  }

  return (
    <>
      {no}
    <li
      style={recuado}
      data-testid="linha"
      data-cor={cor}
      data-marcada={marcada}
      data-selecionada={selecionada}
    >
      <div>
        <span className="caixa">{marcada && '✓'}</span>
        <span>{linha.desafio}</span>
        <span className="pontos" />
        <span>{linha.resposta}</span>
      </div>
      {linha.detalhe && <p>{linha.detalhe}</p>}
    </li>
    </>
  )
}

/** Nota, caution e warning ficam na coluna do texto; o resto começa na margem, como no manual. */
const CLASSE: Record<Exclude<LinhaCadastrada['tipo'], 'item'>, string> = {
  nota: 'nota',
  caution: 'nota',
  warning: 'nota',
  remissao: 'nota',
  divisoria: 'divisoria',
  espera: 'divisoria',
  condicao: 'texto',
  texto: 'texto',
  decisao: 'texto',
  tabela: 'texto',
  fim: 'texto fim-do-caminho',
}

function Tabela({ colunas, linhas }: Extract<LinhaCadastrada, { tipo: 'tabela' }>) {
  return (
    <table>
      {colunas.length > 0 && (
        <thead>
          <tr>
            {colunas.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
      )}
      <tbody>
        {linhas.map((celulas, i) => (
          <tr key={i}>
            {celulas.map((c, j) => (
              <td key={j}>{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
