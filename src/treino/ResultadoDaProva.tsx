import { guardar } from './historico'
import { Janela } from './Janela'
import { Ordem, segundos } from './Revisao'
import type { Treino } from './sessao'

export type Prestada = { treino: Treino; erros: number; total: number; segundos: number }

type Props = { prestadas: readonly Prestada[]; aoFechar: () => void; aoRepetir: () => void }

/** Só aqui a prova mostra o que deu errado. */
export function ResultadoDaProva({ prestadas, aoFechar, aoRepetir }: Props) {
  const semErro = prestadas.filter((p) => p.erros === 0).length
  return (
    <Janela titulo="Resultado da prova" aoFechar={aoFechar}>
      <p className="placar" data-testid="placar">
        <strong>
          {semErro} de {prestadas.length} situações sem erro
        </strong>
      </p>
      <div className="janela-corpo">
        {prestadas.map((p, i) => (
          <details key={i}>
            <summary>
              {p.treino.etapa.nome}: {p.erros === 0 ? 'sem erros' : `erros: ${p.erros}`} em{' '}
              {segundos(p.segundos)}
            </summary>
            <Ordem treino={p.treino} />
          </details>
        ))}
      </div>
      <div className="janela-botoes">
        <button type="button" onClick={aoFechar}>
          Fechar
        </button>
        <button type="button" className="principal" onClick={aoRepetir}>
          Nova prova
        </button>
      </div>
    </Janela>
  )
}

export function guardarProva(prestadas: readonly Prestada[]): void {
  guardar('prova', 'scan', {
    quando: new Date().toISOString(),
    erros: prestadas.filter((p) => p.erros > 0).length,
    total: prestadas.length,
    segundos: prestadas.reduce((s, p) => s + p.segundos, 0),
  })
}
