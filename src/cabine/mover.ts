import type { Controle } from '../../cabine/esquema'

/** Posição seguinte (passo 1) ou anterior (passo -1). Com duas posições, qualquer clique troca. */
export function vizinha({ posicoes }: Controle, atual: string, passo: 1 | -1): string {
  const i = posicoes.indexOf(atual)
  const destino = posicoes.length === 2 ? 1 - i : i + passo
  return posicoes[destino] ?? atual
}

/** Ângulo do knob em cada posição. Duas posições são as pontas de um ajuste contínuo. */
export function anguloDoKnob({ posicoes }: Controle, indice: number): number {
  if (posicoes.length === 2) return indice === 0 ? -140 : 140
  return (indice - Math.floor(posicoes.length / 2)) * 60
}

/** Lugar de cada posição ao longo de um curso centrado em zero. */
export function lugarNoCurso({ posicoes }: Controle, indice: number, curso: number): number {
  return (indice / (posicoes.length - 1) - 0.5) * curso
}
