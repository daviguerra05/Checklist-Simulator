import type { Cabine } from '../motor/tipos'

/** Um componente do esquema. `valor` é o que a janela mostra e compara antes e depois. */
export type No = { readonly ativo: boolean; readonly valor: string }
export type Nos = Readonly<Record<string, No>>

export const no = (ativo: boolean, valor: string): No => ({ ativo, valor })

export const apertado = (cabine: Cabine, botao: string) => cabine[botao] === 'PUSHED IN'

/** Trem em cima é o único sinal de voo que a cabine tem. */
export const emVoo = (cabine: Cabine) => cabine['ldg-gear'] === 'UP'

/** Motor com START/STOP em RUN e combustível aberto conta como girando: não há simulação de partida. */
export const girando = (cabine: Cabine, motor: 1 | 2) =>
  cabine[`start-stop-${motor}`] !== 'STOP' && !apertado(cabine, `shutoff-${motor}`)
