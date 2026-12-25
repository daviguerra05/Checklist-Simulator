import type { LinhaCadastrada } from '../../conteudo/esquema'

/**
 * Linhas por onde o piloto passa em um checklist com decisões. No simulador não há resposta certa
 * para o Yes ou No: vale o caminho com mais itens, que é o que mais treina.
 */
export function caminhoMaisLongo(linhas: readonly LinhaCadastrada[]): ReadonlySet<number> {
  const itens = (c: readonly number[]) => c.filter((i) => linhas[i]?.tipo === 'item').length
  const seguir = (de: number): readonly number[] => {
    const passou: number[] = []
    for (let i = de; i < linhas.length; i++) {
      const linha = linhas[i]!
      passou.push(i)
      if (linha.tipo === 'fim') break
      if (linha.tipo !== 'decisao') continue
      const sim = seguir(i + 1)
      const nao = seguir(linha.destino)
      return [...passou, ...(itens(nao) > itens(sim) ? nao : sim)]
    }
    return passou
  }
  return new Set(seguir(0))
}

/** Item fora do caminho vira texto: continua na página, mas o treino não o cobra. */
export function soCaminho(linhas: readonly LinhaCadastrada[]): readonly LinhaCadastrada[] {
  if (!linhas.some((l) => l.tipo === 'decisao')) return linhas
  const caminho = caminhoMaisLongo(linhas)
  return linhas.map((l, i) =>
    l.tipo === 'item' && !caminho.has(i)
      ? {
          tipo: 'texto',
          texto: `${l.desafio}: ${l.resposta}`,
          fonte: l.fonte,
          conferido: l.conferido,
        }
      : l,
  )
}
