import type { LinhaDeRoteiro } from '../../conteudo/esquema'
import type { Exigencia, Molas, Passo } from './passos'
import type { Evento } from './registro'

export type Situacao = 'certo' | 'fora-de-ordem' | 'esquecido' | 'posicao-errada'
export type Gesto = Extract<Evento, { tipo: 'mover' | 'conferir' | 'ler' }>

export type RevisaoDoScan = {
  readonly correta: readonly {
    readonly linha: number
    readonly exigencia: Exigencia
    readonly situacao: Situacao
  }[]
  readonly feita: readonly {
    readonly gesto: Gesto
    readonly situacao: 'certo' | 'fora-de-ordem' | 'posicao-errada' | 'a-mais'
  }[]
  readonly erros: number
}

/** Compara o que foi feito de memória com a ordem exata da etapa. */
export function avaliarScan(
  passos: readonly Passo[],
  eventos: readonly Evento[],
  molas: Molas,
): RevisaoDoScan {
  const fim = eventos.findIndex((e) => e.tipo === 'abrir-checklist')
  const gestos = gestosDe(fim < 0 ? eventos : eventos.slice(0, fim), molas, idasEVoltas(passos))

  // Exigências na ordem da lista. As de um passo livre dividem a mesma vez.
  let vez = 0
  const alvos = passos.flatMap((p) => {
    if (p.livre) vez++
    return p.exigencias.map((exigencia) => ({
      linha: p.linha,
      exigencia,
      vez: p.livre ? vez : ++vez,
      gesto: -1,
    }))
  })

  // Cada gesto atende a primeira exigência livre da vez atual em diante ou, se não houver, uma anterior.
  let atual = 0
  const alvoDoGesto = gestos.map((g, i) => {
    const livres = alvos.filter((a) => a.gesto < 0 && atende(g, a.exigencia))
    const alvo = livres.find((a) => a.vez >= atual) ?? livres[0]
    if (!alvo) return undefined
    alvo.gesto = i
    atual = Math.max(atual, alvo.vez)
    return alvo
  })

  const naOrdem = maiorSequencia(alvoDoGesto.map((a) => a?.vez))
  const errado = (g: Gesto) =>
    g.tipo !== 'ler' &&
    alvos.some((a) => a.gesto < 0 && mesmoControle(g, a.exigencia))

  const feita = gestos.map((gesto, i) => {
    if (!alvoDoGesto[i]) {
      return { gesto, situacao: errado(gesto) ? 'posicao-errada' : 'a-mais' } as const
    }
    return { gesto, situacao: naOrdem.has(i) ? 'certo' : 'fora-de-ordem' } as const
  })
  const correta = alvos.map(({ linha, exigencia, gesto }) => {
    const situacao: Situacao =
      gesto >= 0
        ? naOrdem.has(gesto)
          ? 'certo'
          : 'fora-de-ordem'
        : feita.some((f) => f.situacao === 'posicao-errada' && mesmoControle(f.gesto, exigencia))
          ? 'posicao-errada'
          : 'esquecido'
    return { linha, exigencia, situacao }
  })

  const erros =
    correta.filter((c) => c.situacao !== 'certo').length +
    feita.filter((f) => f.situacao === 'a-mais').length
  return { correta, feita, erros }
}

/**
 * Posições que a etapa pede em seguida no mesmo controle, como WINGSTAB em ON e depois OFF.
 * Ali, passar pela primeira não é caminho: são dois gestos.
 */
function idasEVoltas(passos: readonly Passo[]): ReadonlySet<string> {
  const pares = new Set<string>()
  const ligar = (a: Exigencia, b: Exigencia) => {
    if (a.tipo === 'controle' && b.tipo === 'controle' && a.controle === b.controle) {
      pares.add(chaveDoPar(a.controle, a.posicao, b.posicao))
    }
  }
  passos.forEach(({ exigencias }, i) => {
    exigencias.forEach((x, j) => j > 0 && ligar(exigencias[j - 1]!, x))
    for (const antes of passos[i - 1]?.exigencias ?? []) {
      for (const x of exigencias) ligar(antes, x)
    }
  })
  return pares
}

const chaveDoPar = (controle: string, de: string | null, para: string | null) =>
  [controle, de, para].join('>')

/** Junta em um gesto só as passagens seguidas pelo mesmo controle e descarta a volta da mola. */
function gestosDe(
  eventos: readonly Evento[],
  molas: Molas,
  pares: ReadonlySet<string>,
): readonly Gesto[] {
  const gestos: Gesto[] = []
  let anterior: Evento | undefined
  for (const e of eventos) {
    const soltou =
      e.tipo === 'mover' &&
      anterior?.tipo === 'mover' &&
      anterior.controle === e.controle &&
      molas[e.controle]?.[anterior.posicao] === e.posicao
    anterior = e
    if (soltou || e.tipo === 'marcar' || e.tipo === 'abrir-checklist' || e.tipo === 'avancar') continue

    const ultimo = gestos.at(-1)
    const passagem =
      e.tipo === 'mover' &&
      ultimo?.tipo === 'mover' &&
      ultimo.controle === e.controle &&
      !molas[e.controle]?.[ultimo.posicao] &&
      !pares.has(chaveDoPar(e.controle, ultimo.posicao, e.posicao))
    if (passagem) gestos.pop()
    gestos.push(e)
  }
  return gestos
}

export function atende(g: Gesto, x: Exigencia): boolean {
  if (g.tipo === 'ler') return x.tipo === 'pagina' && x.pagina === g.pagina
  return mesmoControle(g, x) && x.tipo === 'controle' && [null, g.posicao].includes(x.posicao)
}

function mesmoControle(g: Gesto, x: Exigencia): boolean {
  if (g.tipo === 'ler' || x.tipo === 'pagina') return false
  return x.controle === g.controle || !!x.ou?.includes(g.controle)
}

/** Índices da maior sequência que não volta: quem fica fora dela é que está fora de ordem. */
function maiorSequencia(vezes: readonly (number | undefined)[]): ReadonlySet<number> {
  const melhor: number[][] = []
  vezes.forEach((v, i) => {
    if (v === undefined) {
      melhor.push([])
      return
    }
    let base: number[] = []
    for (let j = 0; j < i; j++) {
      const vj = vezes[j]
      if (vj !== undefined && vj <= v && melhor[j]!.length > base.length) base = melhor[j]!
    }
    melhor.push([...base, i])
  })
  return new Set(melhor.reduce((a, b) => (b.length > a.length ? b : a), []))
}

export type ItemLido = {
  readonly linha: number
  readonly situacao: 'certo' | 'errado' | 'nao-marcado'
  /** O que não estava feito na primeira vez em que o item foi marcado. */
  readonly faltou: readonly Exigencia[]
  readonly segundos: number | null
}

/** Vale a primeira marcação de cada item. O tempo conta desde a marcação anterior. */
export function avaliarLeitura(
  linhas: readonly LinhaDeRoteiro[],
  passos: readonly Passo[],
  eventos: readonly Evento[],
  inicio: number,
  molas: Molas,
): readonly ItemLido[] {
  const lidos = new Map<number, ItemLido>()
  let desde = inicio
  let gestos: Evento[] = []

  for (const e of eventos) {
    if (e.tipo !== 'marcar') {
      gestos.push(e)
      continue
    }
    if (!lidos.has(e.linha)) {
      const passo = passos.find((p) => p.linha === e.linha)
      const faltou = (passo?.exigencias ?? []).filter((x) => !feita(x, passo!, gestos, e, molas))
      lidos.set(e.linha, {
        linha: e.linha,
        situacao: faltou.length === 0 ? 'certo' : 'errado',
        faltou,
        segundos: (e.instante - desde) / 1000,
      })
    }
    desde = e.instante
    gestos = []
  }

  return linhas.flatMap((l, linha) =>
    l.tipo === 'item'
      ? [lidos.get(linha) ?? { linha, situacao: 'nao-marcado', faltou: [], segundos: null }]
      : [],
  )
}

function feita(
  x: Exigencia,
  passo: Passo,
  gestos: readonly Evento[],
  marca: Extract<Evento, { tipo: 'marcar' }>,
  molas: Molas,
): boolean {
  if (x.tipo === 'pagina') return gestos.some((g) => g.tipo === 'ler' && g.pagina === x.pagina)
  if (x.posicao === null) return true
  const moveu = gestos.some(
    (g) => g.tipo === 'mover' && g.controle === x.controle && g.posicao === x.posicao,
  )
  // Mola e sequência não ficam na cabine: só o gesto prova. O resto basta estar na posição.
  if (molas[x.controle]?.[x.posicao]) return moveu
  return marca.cabine[x.controle] === x.posicao || (!passo.livre && moveu)
}
