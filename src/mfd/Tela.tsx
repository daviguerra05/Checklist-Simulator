import { useEffect, useRef } from 'react'
import type { LinhaCadastrada } from '../../conteudo/esquema'
import type { LinhaVista, Visao } from '../motor/tipos'
import { Sinotico } from './Sinotico'
import type { TeclaDaTela } from './teclas'

type Props = {
  visao: Visao<LinhaCadastrada>
  teclas: readonly (TeclaDaTela | null)[]
}

export function Tela({ visao, teclas }: Props) {
  return (
    <div className="tela">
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
      <ul>
        {linhas.map((vista, i) => (
          <LinhaDaTela key={i} vista={vista} />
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

function LinhaDaTela({ vista }: { vista: LinhaVista<LinhaCadastrada> }) {
  const { linha, marcada, selecionada, cor } = vista
  const elemento = useRef<HTMLLIElement>(null)

  // Em checklist mais longo que a tela, a lista acompanha o cursor.
  useEffect(() => {
    if (selecionada) elemento.current?.scrollIntoView({ block: 'nearest' })
  }, [selecionada])

  if (linha.tipo !== 'item') {
    return (
      <li className={linha.tipo === 'divisoria' ? 'divisoria' : 'nota'} data-cor={cor}>
        {linha.texto}
      </li>
    )
  }

  return (
    <li
      ref={elemento}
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
  )
}
