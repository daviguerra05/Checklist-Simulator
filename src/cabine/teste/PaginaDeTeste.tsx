import { useState } from 'react'
import type { Controle, Painel } from '../../../cabine/esquema'
import { cabineInicial, paineis } from '../../dados'
import { ControleDaCabine } from '../ControleDaCabine'
import './teste.css'

// Página provisória da fase 3, para experimentar cada movimento antes de montar a cabine.

const GRUPOS = [
  {
    titulo: 'Chave',
    como: 'Botão esquerdo volta uma posição, direito avança. YAW volta ao meio ao soltar.',
    ids: ['gen-1', 'signs-outlet', 'yaw-trim'],
  },
  {
    titulo: 'Knob seletor',
    como: 'Botão esquerdo gira para a esquerda, direito para a direita. START volta para RUN ao soltar.',
    ids: ['bus-tie', 'test', 'start-stop-1'],
  },
  {
    titulo: 'Botão',
    como: 'Clique aperta e solta. T/O CONFIG só fica apertado enquanto você segura.',
    ids: ['gpu', 'to-config'],
  },
  {
    titulo: 'Botão com proteção',
    como: 'Clique na capa vermelha para abrir, depois no botão. Clique na capa para fechar.',
    ids: ['elec-emer'],
  },
  { titulo: 'Alavanca', como: 'Arraste a manopla.', ids: ['flap', 'thrust-1', 'ldg-gear'] },
  { titulo: 'Punho', como: 'Clique puxa e empurra.', ids: ['oxygen-bottle', 'parking-brake'] },
]

export function PaginaDeTeste() {
  const [cabine, setCabine] = useState(cabineInicial)
  const [conferidos, setConferidos] = useState<readonly string[]>([])

  return (
    <main className="teste">
      <h1>Teste dos seis controles</h1>
      <p>Clicar no nome gravado registra que você conferiu, sem mover o controle.</p>
      {GRUPOS.map(({ titulo, como, ids }) => (
        <section key={titulo}>
          <h2>{titulo}</h2>
          <p>{como}</p>
          <div className="teste-controles">
            {ids.map((id) => {
              const [painel, controle] = achar(id)
              const curso = ((controle.curso ?? 0) / 100) * painel.altura
              const meia = Math.max(26, curso / 2 + 18)
              return (
                <figure key={id}>
                  <svg viewBox={`-34 ${-meia} 68 ${meia * 2}`} height={meia * 6}>
                    <ControleDaCabine
                      controle={controle}
                      posicao={cabine[id]!}
                      curso={curso}
                      aoMover={(posicao) => setCabine((c) => ({ ...c, [id]: posicao }))}
                      aoConferir={() => setConferidos((c) => [...c, id])}
                    />
                  </svg>
                  <figcaption>
                    {cabine[id]}
                    <span data-testid={`conferido-${id}`}>
                      {conferidos.includes(id) && 'conferido'}
                    </span>
                  </figcaption>
                </figure>
              )
            })}
          </div>
        </section>
      ))}
      <footer className="aviso">somente para estudo, não usar em voo</footer>
    </main>
  )
}

function achar(id: string): [Painel, Controle] {
  for (const painel of paineis) {
    const controle = painel.controles.find((c) => c.id === id)
    if (controle) return [painel, controle]
  }
  throw new Error(`Controle inexistente: ${id}`)
}
