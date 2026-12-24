import { useState } from 'react'
import type { ChecklistCadastrado, LinhaCadastrada } from '../../conteudo/esquema'
import { anteriores, guardar } from './historico'
import { Janela } from './Janela'
import { nomearLinha } from './Revisao'

type ComMotivo = Extract<LinhaCadastrada, { tipo: 'item' }> & {
  motivo: NonNullable<Extract<LinhaCadastrada, { tipo: 'item' }>['motivo']>
}

const comMotivo = (etapa: ChecklistCadastrado): readonly ComMotivo[] =>
  etapa.linhas.filter((l): l is ComMotivo => l.tipo === 'item' && l.motivo !== null)

type Pergunta = { item: ComMotivo; opcoes: readonly string[] }

type Props = {
  etapa: ChecklistCadastrado
  etapas: readonly ChecklistCadastrado[]
  aoFechar: () => void
}

/** Só pergunta item que tem trecho de manual. As opções erradas são motivos de outros itens. */
export function Motivos({ etapa, etapas, aoFechar }: Props) {
  const [perguntas] = useState(() => montar(etapa, etapas))
  const [inicio] = useState(() => performance.now())
  const [atual, setAtual] = useState(0)
  const [escolha, setEscolha] = useState<string | null>(null)
  const [acertos, setAcertos] = useState(0)
  const [anterior] = useState(() => anteriores(etapa.id, 'motivo').at(-1))
  const pergunta = perguntas[atual]

  const responder = (opcao: string) => {
    if (escolha !== null || !pergunta) return
    const certos = acertos + (opcao === pergunta.item.motivo.texto ? 1 : 0)
    setEscolha(opcao)
    setAcertos(certos)
    if (atual === perguntas.length - 1) {
      guardar(etapa.id, 'motivo', {
        quando: new Date().toISOString(),
        erros: perguntas.length - certos,
        total: perguntas.length,
        segundos: (performance.now() - inicio) / 1000,
      })
    }
  }

  return (
    <Janela titulo={`Motivos: ${etapa.nome}`} aoFechar={aoFechar}>
      {perguntas.length === 0 && (
        <p>Os manuais da pasta não trazem o motivo de nenhum item desta etapa.</p>
      )}
      {pergunta && (
        <div className="janela-corpo">
          <p>
            {atual + 1} de {perguntas.length}
          </p>
          <h3 data-testid="pergunta">Por que {nomearLinha(pergunta.item)}?</h3>
          <div className="opcoes">
            {pergunta.opcoes.map((opcao) => (
              <button
                key={opcao}
                type="button"
                aria-pressed={escolha === opcao}
                data-situacao={
                  escolha === null
                    ? undefined
                    : opcao === pergunta.item.motivo.texto
                      ? 'certo'
                      : escolha === opcao
                        ? 'errado'
                        : undefined
                }
                onClick={() => responder(opcao)}
              >
                {opcao}
              </button>
            ))}
          </div>
          {escolha !== null && (
            <p data-testid="resposta">
              {escolha === pergunta.item.motivo.texto ? 'Certo.' : 'Não é esse.'}{' '}
              <q lang="en">{pergunta.item.motivo.trecho}</q> {pergunta.item.motivo.fonte.doc} rev.{' '}
              {pergunta.item.motivo.fonte.rev}, {pergunta.item.motivo.fonte.pagina}
            </p>
          )}
        </div>
      )}
      {perguntas.length > 0 && !pergunta && (
        <p className="placar" data-testid="placar">
          <strong>
            {acertos} de {perguntas.length} certos
          </strong>
          {anterior && (
            <span>
              Da última vez: {anterior.total - anterior.erros} de {anterior.total}
            </span>
          )}
        </p>
      )}
      <div className="janela-botoes">
        <button type="button" onClick={aoFechar}>
          Fechar
        </button>
        {pergunta && (
          <button
            type="button"
            className="principal"
            disabled={escolha === null}
            onClick={() => {
              setEscolha(null)
              setAtual(atual + 1)
            }}
          >
            {atual === perguntas.length - 1 ? 'Ver o resultado' : 'Próximo'}
          </button>
        )}
      </div>
    </Janela>
  )
}

function montar(
  etapa: ChecklistCadastrado,
  etapas: readonly ChecklistCadastrado[],
): readonly Pergunta[] {
  const daEtapa = comMotivo(etapa)
  const doVoo = etapas.flatMap(comMotivo)
  return daEtapa.map((item) => {
    const certa = item.motivo.texto
    // Primeiro os da mesma etapa, que confundem mais; o resto do voo completa.
    const outras = [...embaralhar(daEtapa), ...embaralhar(doVoo)].map((i) => i.motivo.texto)
    const erradas = [...new Set(outras)].filter((t) => t !== certa).slice(0, 2)
    return { item, opcoes: embaralhar([certa, ...erradas]) }
  })
}

function embaralhar<T>(lista: readonly T[]): T[] {
  const nova = [...lista]
  for (let i = nova.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[nova[i], nova[j]] = [nova[j]!, nova[i]!]
  }
  return nova
}
