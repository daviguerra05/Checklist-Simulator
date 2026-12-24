import { useReducer, useState } from 'react'
import { Cabine } from './cabine/Cabine'
import { cabineInicial, dados, etapas, molas, paineis } from './dados'
import { Mfd } from './mfd/Mfd'
import { estadoInicial, estadoNoChecklist } from './motor/motor'
import type { Comando } from './motor/tipos'
import { ver } from './motor/ver'
import { avaliarLeitura, avaliarScan } from './treino/avaliar'
import { BarraDeTreino, type Modo } from './treino/BarraDeTreino'
import { roteiro } from './treino/demonstracao'
import { anteriores, guardar, type Resultado } from './treino/historico'
import { Motivos } from './treino/Motivos'
import { passosDe } from './treino/passos'
import { cabineAntes, sortear } from './treino/preparar'
import { Revisao } from './treino/Revisao'
import { type AcaoDaSessao, reduzirSessao, type Sessao, type Treino } from './treino/sessao'
import { useReproducao } from './treino/useReproducao'

/** Etapas que o SOP faz em silêncio ou só de memória: abrem direto em scan flow. */
const DIRETO_EM_SCAN = ['after-takeoff-climb', 'before-landing']

const reduzir = (sessao: Sessao, acao: AcaoDaSessao) => reduzirSessao(dados, sessao, acao)

type Janela =
  | { tipo: 'revisao'; treino: Treino; resultado: Resultado; anterior: Resultado | undefined }
  | { tipo: 'motivos' }

export function App() {
  const [sessao, enviar] = useReducer(reduzir, null, () => ({
    motor: estadoInicial(dados, cabineInicial),
    treino: null,
  }))
  const [indice, setIndice] = useState(0)
  const [modo, setModo] = useState<Modo>('leitura')
  const [janela, setJanela] = useState<Janela | null>(null)
  const demo = useReproducao()

  const etapa = etapas[indice]!
  const quadro = demo.quadro
  const motor = quadro?.estado ?? sessao.motor
  const visao = ver(dados, motor)

  const comandar = (comando: Comando) => {
    // Na Demonstração, quem comanda é o roteiro.
    if (!quadro) enviar({ tipo: 'motor', comando, instante: performance.now() })
  }

  const parar = () => {
    demo.parar()
    enviar({ tipo: 'encerrar' })
  }

  const escolherEtapa = (novo: number) => {
    parar()
    setIndice(novo)
    setModo(DIRETO_EM_SCAN.includes(etapas[novo]!.id) ? 'scan' : modo === 'scan' ? 'leitura' : modo)
  }

  const comecar = () => {
    if (modo === 'motivo') {
      setJanela({ tipo: 'motivos' })
      return
    }
    const passos = passosDe(etapa.linhas, molas)
    const antes = cabineAntes(etapas, indice, cabineInicial, molas)
    const cabine = sortear(passos, antes, dados.controles, molas, Math.random)
    const inicio = estadoNoChecklist(dados, cabine, etapa.id, modo !== 'scan')
    if (modo === 'demonstracao') {
      demo.tocar(roteiro(dados, inicio, etapa, molas))
      return
    }
    const treino: Treino = { etapa, modo, inicio: performance.now(), eventos: [] }
    enviar({ tipo: 'comecar', motor: inicio, treino })
  }

  const terminar = () => {
    if (demo.quadro) {
      parar()
      return
    }
    const { treino } = sessao
    if (!treino) return
    const passos = passosDe(treino.etapa.linhas, molas)
    const [erros, total] =
      treino.modo === 'scan'
        ? [
            avaliarScan(passos, treino.eventos, molas).erros,
            passos.flatMap((p) => p.exigencias).length,
          ]
        : contar(avaliarLeitura(treino.etapa.linhas, passos, treino.eventos, treino.inicio, molas))
    const fim = treino.eventos.findLast((e) => e.tipo !== 'abrir-checklist')?.instante
    const resultado: Resultado = {
      quando: new Date().toISOString(),
      erros,
      total,
      segundos: ((fim ?? treino.inicio) - treino.inicio) / 1000,
    }
    setJanela({
      tipo: 'revisao',
      treino,
      resultado,
      anterior: anteriores(treino.etapa.id, treino.modo).at(-1),
    })
    guardar(treino.etapa.id, treino.modo, resultado)
    enviar({ tipo: 'encerrar' })
  }

  return (
    <>
      <main className="posto">
        <Cabine
          paineis={paineis}
          posicoes={motor.cabine}
          aoMover={(controle, posicao) => comandar({ tipo: 'mover', controle, posicao })}
          aoConferir={(controle) =>
            enviar({ tipo: 'conferir', controle, instante: performance.now() })
          }
          destaque={quadro?.controle}
        />
        <div className="posto-mfd">
          <Mfd visao={visao} enviar={comandar} />
          <BarraDeTreino
            etapas={etapas}
            indice={indice}
            aoEscolherEtapa={escolherEtapa}
            modo={modo}
            aoEscolherModo={(m) => {
              parar()
              setModo(m)
            }}
            treinando={sessao.treino !== null}
            demo={demo}
            aoComecar={comecar}
            aoTerminar={terminar}
          />
          <p className="ajuda">
            Cabine: clique no painel para ampliar, fora dele ou Esc para voltar · Botão esquerdo do
            mouse gira para a esquerda, direito para a direita · Clique no nome confere sem mover
            <br />
            MFD: roda do mouse gira o FMS pequeno, Shift + roda o grande · Enter: ENT · Backspace:
            CLR
          </p>
        </div>
      </main>
      {janela?.tipo === 'revisao' && (
        <Revisao
          {...janela}
          aoFechar={() => setJanela(null)}
          aoRepetir={() => {
            setJanela(null)
            comecar()
          }}
          aoResponderMotivos={() => setJanela({ tipo: 'motivos' })}
        />
      )}
      {janela?.tipo === 'motivos' && (
        <Motivos key={etapa.id} etapa={etapa} etapas={etapas} aoFechar={() => setJanela(null)} />
      )}
      <footer className="aviso">somente para estudo, não usar em voo</footer>
    </>
  )
}

function contar(itens: ReturnType<typeof avaliarLeitura>): [number, number] {
  return [itens.filter((i) => i.situacao !== 'certo').length, itens.length]
}
