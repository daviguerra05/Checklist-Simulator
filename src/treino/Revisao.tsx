import type { LinhaDeRoteiro } from '../../conteudo/esquema'
import { molas, nomeDoControle } from '../dados'
import { avaliarLeitura, avaliarScan, type Gesto } from './avaliar'
import type { Resultado } from './historico'
import { Janela } from './Janela'
import { type Exigencia, passosDe } from './passos'
import type { Treino } from './sessao'

const SITUACAO = {
  certo: 'certo',
  errado: 'errado',
  'nao-marcado': 'não marcado',
  'fora-de-ordem': 'fora de ordem',
  esquecido: 'esquecido',
  'posicao-errada': 'posição errada',
  'a-mais': 'a mais',
}

type Props = {
  treino: Treino
  resultado: Resultado
  anterior: Resultado | undefined
  aoFechar: () => void
  aoRepetir: () => void
  aoResponderMotivos: () => void
}

export function Revisao(props: Props) {
  const { treino, resultado, anterior } = props
  return (
    <Janela titulo={`Revisão: ${treino.etapa.nome}`} aoFechar={props.aoFechar}>
      <p className="placar" data-testid="placar">
        <strong>{contarErros(resultado.erros)}</strong> em {segundos(resultado.segundos)}
        {anterior && (
          <span>
            Da última vez: {contarErros(anterior.erros)} em {segundos(anterior.segundos)}
          </span>
        )}
      </p>
      <div className="janela-corpo">
        {treino.modo === 'scan' || treino.etapa.tipo !== 'etapa' ? (
          <Ordem treino={treino} />
        ) : (
          <Itens treino={treino} />
        )}
      </div>
      <div className="janela-botoes">
        <button type="button" onClick={props.aoFechar}>
          Fechar
        </button>
        <button type="button" onClick={props.aoResponderMotivos}>
          Responder os motivos
        </button>
        <button type="button" className="principal" onClick={props.aoRepetir}>
          Repetir a etapa
        </button>
      </div>
    </Janela>
  )
}

/** Scan flow: a sequência feita ao lado da correta. */
export function Ordem({ treino }: { treino: Treino }) {
  const { linhas } = treino.etapa
  const { correta, feita } = avaliarScan(passosDe(linhas, molas), treino.eventos, molas)
  let desde = treino.inicio
  const semControle = linhas.filter(
    (l) => l.tipo === 'item' && l.acoes.length === 0 && !('consulta' in l && l.consulta),
  )

  return (
    <div className="lado-a-lado">
      <section>
        <h3>Sequência correta</h3>
        <ol data-testid="correta">
          {correta.map((c, i) => (
            <li key={i} data-situacao={c.situacao}>
              <span>{nomearExigencia(c.exigencia)}</span>
              <em>{SITUACAO[c.situacao]}</em>
              {c.linha !== correta[i + 1]?.linha && <Motivo linha={linhas[c.linha]} />}
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h3>O que você fez</h3>
        {feita.length === 0 && <p>Nenhuma chave foi acionada ou conferida.</p>}
        <ol data-testid="feita">
          {feita.map(({ gesto, situacao }, i) => {
            const tempo = (gesto.instante - desde) / 1000
            desde = gesto.instante
            return (
              <li key={i} data-situacao={situacao}>
                <span>{nomearGesto(gesto)}</span>
                <em>
                  {situacao !== 'certo' && `${SITUACAO[situacao]}, `}
                  {segundos(tempo)}
                </em>
              </li>
            )
          })}
        </ol>
      </section>
      {semControle.length > 0 && (
        <p>Sem controle na cabine, não entram na ordem: {semControle.map(nomearLinha).join('; ')}.</p>
      )}
    </div>
  )
}

/** Ler e fazer: acerto na primeira tentativa e tempo de cada item. */
function Itens({ treino }: { treino: Treino }) {
  const { linhas } = treino.etapa
  const itens = avaliarLeitura(
    linhas,
    passosDe(linhas, molas),
    treino.eventos,
    treino.inicio,
    molas,
  )
  return (
    <ol data-testid="itens">
      {itens.map((i) => (
        <li key={i.linha} data-situacao={i.situacao}>
          <span>{nomearLinha(linhas[i.linha])}</span>
          <em>
            {i.situacao !== 'certo' && SITUACAO[i.situacao]}
            {i.situacao === 'errado' && ': '}
            {i.segundos !== null && i.situacao === 'certo' && segundos(i.segundos)}
            {i.faltou.map(nomearExigencia).join('; ')}
          </em>
          <Motivo linha={linhas[i.linha]} />
        </li>
      ))}
    </ol>
  )
}

function Motivo({ linha }: { linha: LinhaDeRoteiro | undefined }) {
  if (linha?.tipo !== 'item' || !linha.motivo) return null
  const { texto, trecho, fonte } = linha.motivo
  return (
    <small>
      {texto} <q lang="en">{trecho}</q> {fonte.doc} rev. {fonte.rev}, {fonte.pagina}
    </small>
  )
}

export function nomearLinha(linha: LinhaDeRoteiro | undefined): string {
  return linha?.tipo === 'item' ? `${linha.desafio}: ${linha.resposta}` : ''
}

function nomearExigencia(x: Exigencia): string {
  if (x.tipo === 'pagina') return `Ler a página ${x.pagina}`
  return `${nomeDoControle(x.controle)}: ${x.posicao ?? 'conforme o voo'}`
}

function nomearGesto(g: Gesto): string {
  if (g.tipo === 'ler') return `Leu a página ${g.pagina}`
  const nome = `${nomeDoControle(g.controle)}: ${g.posicao}`
  return g.tipo === 'conferir' ? `${nome} (conferido)` : nome
}

function contarErros(erros: number): string {
  return erros === 0 ? 'Sem erros' : erros === 1 ? '1 erro' : `${erros} erros`
}

export function segundos(valor: number): string {
  if (valor < 60) return `${valor.toFixed(1).replace('.', ',')} s`
  return `${Math.floor(valor / 60)} min ${Math.round(valor % 60)} s`
}
