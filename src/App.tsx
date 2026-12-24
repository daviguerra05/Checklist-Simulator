import { useReducer, useState } from 'react'
import { Cabine } from './cabine/Cabine'
import { cabineInicial, dados, molas, paineis, preparar, treinaveis } from './dados'
import { Mfd } from './mfd/Mfd'
import { estadoInicial, estadoNoChecklist } from './motor/motor'
import type { Comando } from './motor/tipos'
import { ver } from './motor/ver'
import { avaliarLeitura, avaliarScan } from './treino/avaliar'
import { BarraDeTreino, type Modo } from './treino/BarraDeTreino'
import { roteiro } from './treino/demonstracao'
import { Faixa, trechoDaLinha } from './treino/Faixa'
import { anteriores, guardar, type Resultado } from './treino/historico'
import { Motivos } from './treino/Motivos'
import { passosDe } from './treino/passos'
import { sortear } from './treino/preparar'
import { andamento } from './treino/progresso'
import { guardarProva, type Prestada, ResultadoDaProva } from './treino/ResultadoDaProva'
import { Revisao } from './treino/Revisao'
import { type AcaoDaSessao, reduzirSessao, type Sessao, type Treino } from './treino/sessao'
import { type Prova, sortearProva } from './treino/prova'
import { useReproducao } from './treino/useReproducao'

/** Etapas que o SOP faz em silêncio ou só de memória: abrem direto em scan flow. */
const DIRETO_EM_SCAN = ['after-takeoff-climb', 'before-landing']

const reduzir = (sessao: Sessao, acao: AcaoDaSessao) => reduzirSessao(dados, sessao, acao)

type Janela =
  | { tipo: 'revisao'; treino: Treino; resultado: Resultado; anterior: Resultado | undefined }
  | { tipo: 'motivos' }
  | { tipo: 'prova'; prestadas: readonly Prestada[] }

export function App() {
  const [sessao, enviar] = useReducer(reduzir, null, () => ({
    motor: estadoInicial(dados, cabineInicial),
    treino: null,
  }))
  const [indice, setIndice] = useState(0)
  const [modo, setModo] = useState<Modo>('leitura')
  const [janela, setJanela] = useState<Janela | null>(null)
  const [prova, setProva] = useState<Prova | null>(null)
  /** O que a Demonstração mostra, com o motor afetado já definido. */
  const [demonstrada, setDemonstrada] = useState<Treino['etapa'] | null>(null)
  const demo = useReproducao()

  const etapa = treinaveis[indice]!
  const { quadro } = demo
  const { treino } = sessao
  const motor = quadro?.estado ?? sessao.motor

  const comandar = (comando: Comando) => {
    // Na Demonstração, quem comanda é o roteiro.
    if (!quadro) enviar({ tipo: 'motor', comando, instante: performance.now() })
  }

  const parar = () => {
    demo.parar()
    setProva(null)
    enviar({ tipo: 'encerrar' })
  }

  const escolherEtapa = (novo: number) => {
    const { id, tipo } = treinaveis[novo]!
    parar()
    setIndice(novo)
    // Emergência é de memória; as demais abrem em Ler e fazer.
    const deMemoria = tipo === 'emergencia' || DIRETO_EM_SCAN.includes(id)
    setModo(deMemoria ? 'scan' : modo === 'scan' ? 'leitura' : modo)
  }

  const comecar = (id = etapa.id, como = modo) => {
    if (como === 'motivo') {
      setJanela({ tipo: 'motivos' })
      return
    }
    const { alvo, cabine: arrumada } = preparar(id, Math.random() < 0.5 ? 1 : 2)
    const noMfd = alvo.tipo === 'etapa'
    const passos = passosDe(alvo.linhas, molas)
    // No meio de um procedimento o avião está em uso: só as etapas normais têm chave fora do lugar.
    const cabine = noMfd
      ? sortear(passos, arrumada, dados.controles, molas, Math.random)
      : arrumada
    const inicio = noMfd
      ? estadoNoChecklist(dados, cabine, alvo.id, como !== 'scan')
      : estadoInicial(dados, cabine)
    if (como === 'demonstracao') {
      setDemonstrada(alvo)
      demo.tocar(roteiro(dados, inicio, alvo.linhas, noMfd, molas))
      return
    }
    enviar({
      tipo: 'comecar',
      motor: inicio,
      treino: { etapa: alvo, modo: como, inicio: performance.now(), eventos: [] },
    })
  }

  const comecarProva = () => {
    const nova = sortearProva(treinaveis, Math.random)
    setJanela(null)
    demo.parar()
    setProva(nova)
    comecar(nova.fila[0], 'scan')
  }

  const terminar = () => {
    if (quadro) {
      parar()
      return
    }
    if (!treino) return
    const resultado = medir(treino)
    enviar({ tipo: 'encerrar' })

    if (prova) {
      const prestadas = [...prova.prestadas, { treino, ...resultado }]
      const proxima = prova.fila[prestadas.length]
      if (proxima) {
        setProva({ ...prova, prestadas })
        comecar(proxima, 'scan')
      } else {
        guardarProva(prestadas)
        setProva(null)
        setJanela({ tipo: 'prova', prestadas })
      }
      return
    }
    const { id } = treino.etapa
    const anterior = anteriores(id, treino.modo).at(-1)
    setJanela({ tipo: 'revisao', treino, resultado, anterior })
    guardar(id, treino.modo, resultado)
  }

  const progresso =
    treino && treino.etapa.tipo !== 'etapa'
      ? andamento(treino.etapa.linhas, treino.eventos, molas)
      : null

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
          <Mfd visao={ver(dados, motor)} enviar={comandar} />
          <BarraDeTreino
            treinaveis={treinaveis}
            indice={indice}
            aoEscolherEtapa={escolherEtapa}
            modo={modo}
            aoEscolherModo={(m) => {
              parar()
              setModo(m)
            }}
            treino={treino}
            prova={prova}
            demo={demo}
            aoComecar={() => comecar()}
            aoComecarProva={comecarProva}
            aoTerminar={terminar}
            aoDesistir={parar}
            aoAbrirCas={(checklist) => comandar({ tipo: 'abrir', checklist })}
          />
          {progresso && treino && (
            <Faixa
              etapa={treino.etapa}
              {...progresso}
              mostrarAcoes={treino.modo === 'leitura'}
              aoAvancar={() => enviar({ tipo: 'avancar', instante: performance.now() })}
            />
          )}
          {quadro && demonstrada && demonstrada.tipo !== 'etapa' && (
            <Faixa
              etapa={demonstrada}
              {...trechoDaLinha(demonstrada.linhas, quadro.linha)}
              mostrarAcoes
            />
          )}
          {!treino && !quadro && <Ajuda />}
        </div>
      </main>
      {janela?.tipo === 'revisao' && (
        <Revisao
          {...janela}
          aoFechar={() => setJanela(null)}
          aoRepetir={() => {
            setJanela(null)
            comecar(janela.treino.etapa.id, janela.treino.modo)
          }}
          aoResponderMotivos={() => setJanela({ tipo: 'motivos' })}
        />
      )}
      {janela?.tipo === 'motivos' && (
        <Motivos
          key={etapa.id}
          etapa={etapa}
          etapas={treinaveis}
          aoFechar={() => setJanela(null)}
        />
      )}
      {janela?.tipo === 'prova' && (
        <ResultadoDaProva
          prestadas={janela.prestadas}
          aoFechar={() => setJanela(null)}
          aoRepetir={comecarProva}
        />
      )}
      <footer className="aviso">somente para estudo, não usar em voo</footer>
    </>
  )
}

function medir(treino: Treino): Resultado {
  const { etapa, modo, eventos, inicio } = treino
  const passos = passosDe(etapa.linhas, molas)
  const fim = eventos.findLast((e) => e.tipo !== 'abrir-checklist')?.instante ?? inicio
  const base = { quando: new Date().toISOString(), segundos: (fim - inicio) / 1000 }
  // Procedimento não se marca no MFD: nos dois modos, vale a ordem do que foi feito.
  if (modo === 'scan' || etapa.tipo !== 'etapa') {
    const total = passos.flatMap((p) => p.exigencias).length
    return { ...base, erros: avaliarScan(passos, eventos, molas).erros, total }
  }
  const itens = avaliarLeitura(etapa.linhas, passos, eventos, inicio, molas)
  return {
    ...base,
    erros: itens.filter((i) => i.situacao !== 'certo').length,
    total: itens.length,
  }
}

function Ajuda() {
  return (
    <>
      <p className="ajuda para-mouse">
        Cabine: clique amplia o painel, Esc volta · Botão esquerdo gira para a esquerda, direito
        para a direita · Clique no nome confere
        <br />
        MFD: roda do mouse gira o FMS pequeno, Shift + roda o grande · Enter: ENT · Backspace: CLR
      </p>
      <p className="ajuda para-toque">
        Cabine: toque no painel para ampliar e fora dele para voltar · Toque no lado da chave ou do
        knob para onde quer mover · Arraste as alavancas · Toque no nome confere sem mover
        <br />
        MFD: toque no lado direito ou esquerdo do FMS para girar
      </p>
    </>
  )
}
