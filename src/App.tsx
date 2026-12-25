import { useReducer, useState } from 'react'
import { BarraDeConfiguracao } from './BarraDeConfiguracao'
import { Cabine, REGIOES } from './cabine/Cabine'
import { useConfiguracao } from './configuracao'
import {
  cabineInicial,
  dados,
  molas,
  nomeDoControle,
  painelDe,
  paineis,
  preparar,
  treinaveis,
} from './dados'
import { Mfd } from './mfd/Mfd'
import { checklistDe } from './motor/consultas'
import { estadoNoChecklist, executar } from './motor/motor'
import type { Comando } from './motor/tipos'
import { ver } from './motor/ver'
import { JanelaDoSistema } from './sistemas/JanelaDoSistema'
import { useSistema } from './sistemas/useSistema'
import { Pfd } from './telas/Pfd'
import { useEnergizacao } from './telas/useEnergizacao'
import { avaliarLeitura, avaliarScan } from './treino/avaliar'
import { BarraDeTreino, type Modo } from './treino/BarraDeTreino'
import { roteiro } from './treino/demonstracao'
import { Faixa, trechoDaLinha } from './treino/Faixa'
import { anteriores, guardar, type Resultado } from './treino/historico'
import { Motivos } from './treino/Motivos'
import { passosDe } from './treino/passos'
import { sortear } from './treino/preparar'
import { andamento } from './treino/progresso'
import { type Alvo, alvoDasExigencias, proximaAcao } from './treino/proxima'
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
    motor: estadoNoChecklist(dados, cabineInicial, treinaveis[0]!.mfd, true),
    treino: null,
    gestos: [],
  }))
  const [indice, setIndice] = useState(0)
  const [modo, setModo] = useState<Modo>('leitura')
  const [janela, setJanela] = useState<Janela | null>(null)
  const [prova, setProva] = useState<Prova | null>(null)
  /** O que a Demonstração mostra, com o motor afetado já definido. */
  const [demonstrada, setDemonstrada] = useState<Treino['etapa'] | null>(null)
  const [afetado, setAfetado] = useState<1 | 2 | null>(null)
  /** Muda quando a cabine é trocada inteira: isso não é gesto do piloto. */
  const [origem, setOrigem] = useState(0)
  const [configuracao, mudarConfiguracao] = useConfiguracao()
  const demo = useReproducao(configuracao)

  const etapa = treinaveis[indice]!
  const { quadro } = demo
  const { treino } = sessao
  const motor = quadro?.estado ?? sessao.motor
  const { fases, terminar: terminarInicio } = useEnergizacao(motor.cabine, origem)
  const sistema = useSistema(motor.cabine, origem, quadro ? quadro.linha : null)

  const comandar = (comando: Comando) => {
    // Na Demonstração, quem comanda é o roteiro.
    if (!quadro) enviar({ tipo: 'motor', comando, instante: performance.now() })
  }

  const parar = () => {
    // Sair da Demonstração devolve a cabine de antes dela.
    if (quadro) setOrigem((o) => o + 1)
    demo.parar()
    setProva(null)
    enviar({ tipo: 'encerrar' })
  }

  const escolherEtapa = (novo: number) => {
    const { id, tipo, mfd } = treinaveis[novo]!
    parar()
    setIndice(novo)
    // O MFD já abre o checklist, e a cabine fica como estaria naquele momento do voo.
    setOrigem((o) => o + 1)
    enviar({
      tipo: 'comecar',
      motor: {
        ...executar(dados, sessao.motor, { tipo: 'abrir', checklist: mfd }),
        cabine: preparar(id, 1).cabine,
      },
      treino: null,
    })
    // Emergência é de memória; as demais abrem em Ler e fazer.
    const deMemoria = tipo === 'emergencia' || DIRETO_EM_SCAN.includes(id)
    setModo(deMemoria ? 'scan' : modo === 'scan' ? 'leitura' : modo)
  }

  const comecar = (id = etapa.id, como = modo) => {
    if (como === 'motivo') {
      setJanela({ tipo: 'motivos' })
      return
    }
    const sorteio = preparar(id, Math.random() < 0.5 ? 1 : 2)
    const { alvo, doVoo, cabine: arrumada } = sorteio
    const passos = passosDe(alvo.linhas, molas)
    // No meio de um procedimento o avião está em uso: só as etapas normais têm chave fora do lugar.
    const cabine = doVoo
      ? sortear(passos, arrumada, dados.controles, molas, Math.random)
      : arrumada
    // No scan flow o checklist certo já está escolhido, mas a página só abre com CHKLIST.
    const inicio = estadoNoChecklist(dados, cabine, alvo.mfd, como !== 'scan')
    setAfetado(sorteio.afetado)
    setOrigem((o) => o + 1)
    if (como === 'demonstracao') {
      setDemonstrada(alvo)
      demo.tocar(roteiro(dados, inicio, alvo.linhas, alvo.tipo === 'etapa', molas, painelDe))
      return
    }
    enviar({
      tipo: 'comecar',
      motor: inicio,
      treino: { etapa: alvo, modo: como, inicio: performance.now(), eventos: [] },
    })
  }

  const comecarProva = () => {
    const nova = sortearProva(
      treinaveis.filter((t) => t.naProva),
      Math.random,
    )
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

  // De memória não há dica: nem no scan flow, nem na prova.
  const comDica = configuracao.destaque && !quadro && !prova && treino?.modo !== 'scan'
  const linhasNoMfd =
    treino?.etapa.mfd === motor.local.checklist && treino.etapa.tipo === 'etapa'
      ? treino.etapa.linhas
      : checklistDe(dados, motor.local).linhas
  const alvo: Alvo | null = !comDica
    ? null
    : progresso
      ? alvoDasExigencias(progresso.faltam)
      : proximaAcao(linhasNoMfd, motor, sessao.gestos, molas)
  const localizando = quadro?.localizar && configuracao.destaque ? quadro.controle : null
  const alvos = localizando ? [localizando] : alvo?.tipo === 'controles' ? alvo.ids : []
  const pfdsLigando = ([1, 2] as const).filter((n) => fases[`pfd${n}`] === 'ligando')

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
          destaque={localizando ? null : quadro?.controle}
          iluminar={configuracao.destaque}
          alvos={alvos}
          inteira={localizando !== null}
          telas={fases}
        >
          {configuracao.sinoticos && !prova && sistema.mudanca && (
            <JanelaDoSistema
              mudanca={sistema.mudanca}
              cabine={motor.cabine}
              aoFechar={sistema.fechar}
            />
          )}
          {pfdsLigando.length > 0 && (
            <div className="pfds-ligando" data-testid="pfds-ligando">
              {pfdsLigando.map((n) => (
                <svg key={n} viewBox="0 0 290 206" style={{ gridColumn: n }}>
                  <Pfd numero={n} fase="ligando" />
                </svg>
              ))}
            </div>
          )}
        </Cabine>
        <div className="posto-mfd">
          <Mfd
            visao={ver(dados, motor)}
            enviar={comandar}
            realce={alvo?.tipo === 'tecla' ? alvo.tecla : null}
            ligando={fases.mfd === 'ligando'}
            aoTerminarInicio={() => terminarInicio('mfd')}
          />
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
            afetado={afetado}
            onde={treino && alvo ? ondeFica(alvo) : null}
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
      <BarraDeConfiguracao configuracao={configuracao} aoMudar={mudarConfiguracao} />
    </>
  )
}

/** Lugar da próxima ação, por extenso. */
function ondeFica(alvo: Alvo): string {
  if (alvo.tipo === 'tecla') {
    const passar = alvo.tecla === 'FMS' ? ', até o próximo item do caminho' : ''
    return `Moldura do MFD (bezel) › ${alvo.tecla}${passar}`
  }
  const regioes = new Set(alvo.ids.flatMap((c) => painelDe(c)?.regiao ?? []))
  const onde = [...regioes].map((r) => REGIOES[r]).join(' e ')
  return `${onde} › ${alvo.ids.map(nomeDoControle).join(', ')}`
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
