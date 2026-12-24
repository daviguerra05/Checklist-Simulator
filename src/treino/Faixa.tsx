import type { LinhaDeRoteiro } from '../../conteudo/esquema'
import type { Treinavel } from '../dados'

type Props = {
  etapa: Treinavel
  /** Momento do voo e linhas dele que aparecem agora. */
  momento: number
  visiveis: readonly number[]
  /** De memória, a faixa só dá o momento, os avisos e as chamadas: as ações ficam escondidas. */
  mostrarAcoes: boolean
  terminou?: boolean
  precisaAvancar?: boolean
  aoAvancar?: () => void
}

/** Momento do voo, chamadas de PF e PM e, fora do scan flow, a próxima ação. */
export function Faixa(props: Props) {
  const { etapa, momento, visiveis, mostrarAcoes, terminou, precisaAvancar, aoAvancar } = props
  const momentos = etapa.linhas.flatMap((l) => (l.tipo === 'momento' ? [l.texto] : []))
  const linhas = visiveis.flatMap((i) => {
    const linha = etapa.linhas[i]
    return linha && (mostrarAcoes || linha.tipo !== 'item') ? [{ i, linha }] : []
  })

  if (terminou) {
    return (
      <div className="faixa" data-testid="faixa">
        <strong>Fim do procedimento</strong>
        <p>Clique em Terminar para ver a revisão.</p>
      </div>
    )
  }
  return (
    <div className="faixa" data-testid="faixa" aria-live="polite">
      <strong data-testid="momento">{momentos[momento]}</strong>
      <ul>
        {linhas.map(({ i, linha }) => (
          <li key={i} data-tipo={linha.tipo}>
            <Conteudo linha={linha} />
          </li>
        ))}
      </ul>
      {aoAvancar && (
        <button
          type="button"
          className={precisaAvancar ? 'principal' : undefined}
          onClick={(e) => {
            e.currentTarget.blur()
            aoAvancar()
          }}
        >
          {precisaAvancar ? 'Próximo momento' : 'Pular este momento'}
        </button>
      )}
    </div>
  )
}

function Conteudo({ linha }: { linha: LinhaDeRoteiro }) {
  switch (linha.tipo) {
    case 'chamada':
      return (
        <>
          <b>{linha.quem}</b> “{linha.texto}”
        </>
      )
    case 'item':
      return (
        <>
          {'quem' in linha && <b>{linha.quem}</b>} {linha.desafio}: {linha.resposta}
          {linha.detalhe && <small>{linha.detalhe}</small>}
        </>
      )
    case 'tabela':
      return (
        <table>
          <thead>
            <tr>
              {linha.colunas.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linha.linhas.map((celulas) => (
              <tr key={celulas[0]}>
                {celulas.map((c, i) => (
                  <td key={i}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )
    default:
      return linha.texto
  }
}

/** Na Demonstração: o trecho entre a ação anterior e a que está sendo feita. */
export function trechoDaLinha(linhas: readonly LinhaDeRoteiro[], linha: number) {
  const antes = linhas.slice(0, linha + 1)
  const momento = antes.filter((l) => l.tipo === 'momento').length - 1
  let de = linha
  while (de > 0 && !['item', 'momento'].includes(linhas[de - 1]!.tipo)) de--
  return { momento, visiveis: Array.from({ length: linha - de + 1 }, (_, i) => de + i) }
}
