import { type Explicacao, esquemaSistemas } from '../../conteudo/esquema'
import textos from '../../conteudo/sistemas/explicacoes.json'
import { molas } from '../dados'
import type { Cabine } from '../motor/tipos'
import { nosEletricos } from './eletrico'
import { nosDeCombustivel, nosDeGelo, nosHidraulicos, nosPneumaticos } from './outros'
import type { Nos } from './tipos'

export type Sistema = 'eletrico' | 'pneumatico' | 'combustivel' | 'gelo' | 'hidraulico'

export const SISTEMAS: Record<Sistema, { nome: string; ler: (cabine: Cabine) => Nos }> = {
  eletrico: { nome: 'Sistema elétrico', ler: nosEletricos },
  pneumatico: { nome: 'Ar e pressurização', ler: nosPneumaticos },
  combustivel: { nome: 'Combustível', ler: nosDeCombustivel },
  gelo: { nome: 'Proteção contra gelo', ler: nosDeGelo },
  hidraulico: { nome: 'Sistema hidráulico', ler: nosHidraulicos },
}

const lidos = esquemaSistemas.parse(textos)

const semMotor = (controle: string) => controle.replace(/-[12]$/, '-#')

/** Sistema que a janela mostra quando este controle se move. */
export function sistemaDe(controle: string): Sistema | undefined {
  return (lidos[controle] ?? lidos[semMotor(controle)])?.sistema
}

export function explicar(controle: string, posicao: string): Explicacao | undefined {
  const doPainel = lidos[controle] ?? lidos[semMotor(controle)]
  const achada = doPainel?.posicoes[posicao]
  const motor = controle.at(-1)!
  return achada && { ...achada, texto: achada.texto.replaceAll('#', motor) }
}

export const controlesComSistema = Object.keys(lidos)

/** Primeiro controle de sistema que mudou. A volta da mola não conta: o gesto foi o anterior. */
export function mudou(antes: Cabine, depois: Cabine): string | undefined {
  return Object.keys(depois).find(
    (c) =>
      antes[c] !== depois[c] && sistemaDe(c) && molas[c]?.[antes[c]!] !== depois[c],
  )
}

export function diferencas(antes: Nos, depois: Nos): readonly (readonly [string, string])[] {
  return Object.entries(depois).flatMap(([nome, { valor }]) =>
    antes[nome]?.valor === valor ? [] : [[nome, valor] as const],
  )
}
