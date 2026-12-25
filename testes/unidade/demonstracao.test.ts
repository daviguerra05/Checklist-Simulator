import { describe, expect, test } from 'vitest'
import { dados, molas, painelDe, preparar, treinaveis } from '../../src/dados'
import { estadoNoChecklist } from '../../src/motor/motor'
import { ver } from '../../src/motor/ver'
import { pularItem, roteiro } from '../../src/treino/demonstracao'
import { avaliarLeitura, avaliarScan } from '../../src/treino/avaliar'
import { passosDe } from '../../src/treino/passos'
import { reduzirSessao, type Sessao } from '../../src/treino/sessao'

describe.each(treinaveis.map((t) => [t.id, t.id] as const))('demonstração de %s', (_nome, id) => {
  const { alvo: etapa, cabine } = preparar(id, 2)
  const noMfd = etapa.tipo === 'etapa'
  const inicio = estadoNoChecklist(dados, cabine, etapa.mfd, true)
  const quadros = roteiro(dados, inicio, etapa.linhas, noMfd, molas, painelDe)
  const itens = etapa.linhas.flatMap((l, i) => (l.tipo === 'item' ? [i] : []))
  const comDecisao = etapa.linhas.some((l) => l.tipo === 'decisao')

  test.runIf(noMfd && itens.length > 0)('termina com todos os itens do caminho marcados', () => {
    const { marcados } = quadros.at(-1)!.estado
    expect([...(marcados[id] ?? [])].sort((a, b) => a - b)).toEqual(itens)
    if (comDecisao) return
    expect(ver(dados, quadros.at(-1)!.estado).pagina?.mensagem?.texto).toBe('*Checklist Finished*')
  })

  test.runIf(id.startsWith('memoria-'))('marca os itens de memória também na página do QRH', () => {
    expect(quadros.at(-1)!.estado.marcados[etapa.mfd]).toHaveLength(itens.length)
  })

  test('toda chave se ilumina antes de se mover', () => {
    quadros.forEach((q, i) => {
      const antes = quadros[i - 1]
      if (!antes || antes.estado.cabine === q.estado.cabine) return
      expect(antes.controle).toBe(q.controle)
      expect(q.controle).not.toBeNull()
    })
  })

  test('feita pelo usuário, a mesma sequência não teria erro em nenhum dos dois modos', () => {
    // Reproduz as mudanças da demonstração como comandos do usuário.
    const treino = { etapa, modo: 'leitura', inicio: 0, eventos: [] } as const
    let sessao: Sessao = { motor: inicio, treino, gestos: [] }
    const conferidos = new Set<string>()
    let instante = 0
    quadros.forEach((q, i) => {
      const antes = quadros[i - 1]?.estado ?? inicio
      instante += 100
      const comandar = (comando: Parameters<typeof reduzirSessao>[2] & { tipo: 'motor' }) => {
        sessao = reduzirSessao(dados, sessao, comando)
      }
      for (const [controle, posicao] of Object.entries(q.estado.cabine)) {
        if (antes.cabine[controle] === posicao) continue
        comandar({ tipo: 'motor', comando: { tipo: 'mover', controle, posicao }, instante })
      }
      // Chave que já estava certa, ou que fica conforme o voo: o usuário confere pelo nome.
      const chave = `${q.linha}/${q.controle}`
      const proximo = quadros[i + 1]
      if (
        q.controle &&
        !q.localizar &&
        antes.cabine === q.estado.cabine &&
        (!proximo || proximo.estado.cabine === q.estado.cabine) &&
        !conferidos.has(chave)
      ) {
        conferidos.add(chave)
        sessao = reduzirSessao(dados, sessao, { tipo: 'conferir', controle: q.controle, instante })
      }
      const pagina = q.estado.sistemas?.sinotico
      if (pagina && !antes.sistemas?.sinotico) {
        comandar({ tipo: 'motor', comando: { tipo: 'tecla', tecla: 'SYSTEM' }, instante })
        comandar({ tipo: 'motor', comando: { tipo: 'tecla', tecla: pagina }, instante })
        comandar({ tipo: 'motor', comando: { tipo: 'tecla', tecla: 'CHKLIST' }, instante })
      }
      if (q.estado.marcados !== antes.marcados) {
        // O usuário leva o cursor até o item, pulando o caminho que não segue.
        const { cursor } = antes.local
        for (let n = 0; n < 60 && JSON.stringify(sessao.motor.local.cursor) !== JSON.stringify(cursor); n++) {
          comandar({ tipo: 'motor', comando: { tipo: 'fms', knob: 'pequeno', giro: 1 }, instante })
        }
        comandar({ tipo: 'motor', comando: { tipo: 'ent' }, instante })
      }
    })
    const passos = passosDe(etapa.linhas, molas)
    const eventos = sessao.treino!.eventos
    expect(avaliarScan(passos, eventos, molas).correta.filter((c) => c.situacao !== 'certo')).toEqual([])
    if (!noMfd) return
    expect(
      avaliarLeitura(etapa.linhas, passos, eventos, 0, molas).filter((i) => i.situacao !== 'certo'),
    ).toEqual([])
  })
})

test('avançar e voltar andam de item em item', () => {
  const quadros = [0, 0, 0, 1, 1, 2].map((linha) => ({ linha }) as never)
  expect(pularItem(quadros, 1, 1)).toBe(3)
  expect(pularItem(quadros, 4, -1)).toBe(3)
  expect(pularItem(quadros, 3, -1)).toBe(0)
  expect(pularItem(quadros, 5, 1)).toBe(5)
})
