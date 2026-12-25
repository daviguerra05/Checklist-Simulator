import type { LinhaDeRoteiro } from '../../conteudo/esquema'
import type { Cabine, Estado, Tecla } from '../motor/tipos'
import { atende, type Gesto } from './avaliar'
import { type Exigencia, type Molas, type Passo, passosDe } from './passos'
import type { Evento } from './registro'

/** O que o destaque mostra: chaves da cabine ou uma tecla da moldura do MFD. */
export type Alvo =
  | { readonly tipo: 'controles'; readonly ids: readonly string[] }
  | { readonly tipo: 'tecla'; readonly tecla: Tecla | 'ENT' | 'FMS' }

const ehGesto = (e: Evento): e is Gesto =>
  e.tipo === 'mover' || e.tipo === 'conferir' || e.tipo === 'ler'

/** O que ainda falta fazer no item. Em sequência, só o próximo gesto. */
export function pendentes(
  { exigencias, livre }: Passo,
  eventos: readonly Evento[],
  cabine: Cabine,
  molas: Molas,
): readonly Exigencia[] {
  const gestos = eventos.filter(ehGesto)
  const jaEsta = (x: Exigencia) =>
    x.tipo === 'controle' &&
    x.posicao !== null &&
    !molas[x.controle]?.[x.posicao] &&
    cabine[x.controle] === x.posicao
  if (livre) return exigencias.filter((x) => !jaEsta(x) && !gestos.some((g) => atende(g, x)))

  let i = 0
  for (const g of gestos) {
    if (exigencias[i] && atende(g, exigencias[i]!)) i++
    // Já começou na primeira posição da sequência, e seguiu direto para a segunda.
    else if (i === 0 && exigencias[1] && atende(g, exigencias[1])) i = 2
  }
  if (i === 0 && gestos.length === 0 && jaEsta(exigencias[0]!)) i = 1
  return exigencias.slice(i, i + 1)
}

export function alvoDasExigencias(exigencias: readonly Exigencia[]): Alvo | null {
  const ids = exigencias.flatMap((x) =>
    x.tipo === 'controle'
      ? // Fora de um treino, o lado afetado não foi sorteado: mostra os dois.
        [x.controle, ...(x.ou ?? [])].flatMap((c) =>
          c.includes('#') ? [c.replace('#', '1'), c.replace('#', '2')] : [c],
        )
      : [],
  )
  return ids.length > 0 ? { tipo: 'controles', ids: [...new Set(ids)] } : null
}

/** Próxima ação do item em que está o cursor do checklist. */
export function proximaAcao(
  linhas: readonly LinhaDeRoteiro[],
  estado: Estado,
  gestos: readonly Evento[],
  molas: Molas,
): Alvo | null {
  const { cursor, checklist } = estado.local
  if (!estado.aberta || cursor.em !== 'item') return null
  if (estado.marcados[checklist]?.includes(cursor.linha)) return null
  const linha = linhas[cursor.linha]
  // Item do caminho que o treino não segue: é só girar o FMS até o próximo.
  if (linha?.tipo !== 'item') return { tipo: 'tecla', tecla: 'FMS' }

  const passo = passosDe([linha], molas)[0]
  const falta = passo ? pendentes(passo, gestos, estado.cabine, molas) : []
  const naCabine = alvoDasExigencias(falta)
  if (naCabine) return naCabine

  const pagina = falta.find((x) => x.tipo === 'pagina')
  if (pagina) return { tipo: 'tecla', tecla: estado.sistemas ? pagina.pagina : 'SYSTEM' }
  return { tipo: 'tecla', tecla: estado.sistemas ? 'CHKLIST' : 'ENT' }
}
