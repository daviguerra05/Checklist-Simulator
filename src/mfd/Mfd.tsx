import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { LinhaCadastrada } from '../../conteudo/esquema'
import type { Comando, Tecla, Visao } from '../motor/tipos'
import { InicioDoMfd } from '../telas/InicioDoMfd'
import { Botao } from './Botao'
import './mfd.css'
import { aproximar } from './rolagem'
import { Tela } from './Tela'
import { teclasDaTela } from './teclas'

type Knob = 'grande' | 'pequeno'
type Giro = 1 | -1

const LARGURA_TECLA = 800 / 12
/** Rolagem que vale um clique do knob. Um passo da roda do mouse passa disso; o touchpad acumula. */
const PASSO_DA_RODA = 50

const TECLADO: Record<string, Comando | undefined> = {
  Enter: { tipo: 'ent' },
  Backspace: { tipo: 'clr' },
  ArrowDown: { tipo: 'fms', knob: 'pequeno', giro: 1 },
  ArrowUp: { tipo: 'fms', knob: 'pequeno', giro: -1 },
  ArrowRight: { tipo: 'fms', knob: 'grande', giro: 1 },
  ArrowLeft: { tipo: 'fms', knob: 'grande', giro: -1 },
}

type Props = {
  visao: Visao<LinhaCadastrada>
  enviar: (comando: Comando) => void
  /** Tecla da moldura a destacar. */
  realce?: Tecla | 'ENT' | 'FMS' | null
  /** Página de inicialização, logo depois de receber energia. */
  ligando?: boolean
  aoTerminarInicio?: () => void
}

export function Mfd({ visao, enviar, realce, ligando = false, aoTerminarInicio }: Props) {
  const moldura = useRef<HTMLDivElement>(null)
  const rolagem = useRef(0)
  const [angulo, setAngulo] = useState({ grande: 0, pequeno: 0 })
  const teclas = teclasDaTela(visao)

  const acionar = (comando: Comando) => {
    if (ligando) {
      // ENT ou a última tecla da direita encerra a inicialização; o resto não responde.
      const ultima = teclas.at(-1)?.tecla
      if (comando.tipo === 'ent' || (comando.tipo === 'tecla' && comando.tecla === ultima)) {
        aoTerminarInicio?.()
      }
      return
    }
    // Se o cursor pulou para longe, o texto do caminho passa antes de seguir ou marcar.
    const lista = moldura.current?.querySelector<HTMLElement>('[data-testid=lista]')
    const segue = comando.tipo === 'fms' || comando.tipo === 'ent'
    if (lista && segue && !aproximar(lista)) return
    if (comando.tipo === 'fms') {
      const { knob, giro } = comando
      setAngulo((a) => ({ ...a, [knob]: a[knob] + giro * 20 }))
    }
    enviar(comando)
  }

  const aoTeclar = useEffectEvent((e: KeyboardEvent) => {
    // Lista, botão ou janela do treino em foco: a tecla é deles.
    if (e.target instanceof Element && e.target.closest('select, button, input, dialog')) return
    const comando = TECLADO[e.key]
    if (!comando || e.ctrlKey || e.altKey || e.metaKey) return
    e.preventDefault()
    // Segurar ENT ou CLR não pode marcar ou desmarcar vários itens.
    if (e.repeat && comando.tipo !== 'fms') return
    acionar(comando)
  })

  const aoRolar = useEffectEvent((e: WheelEvent) => {
    if (e.ctrlKey) return
    e.preventDefault()
    // Com Shift, alguns navegadores entregam a rolagem no eixo horizontal.
    rolagem.current += e.deltaY || e.deltaX
    if (Math.abs(rolagem.current) < PASSO_DA_RODA) return
    const giro = rolagem.current > 0 ? 1 : -1
    rolagem.current = 0
    acionar({ tipo: 'fms', knob: e.shiftKey ? 'grande' : 'pequeno', giro })
  })

  useEffect(() => {
    const elemento = moldura.current
    const teclar = (e: KeyboardEvent) => aoTeclar(e)
    const rolar = (e: WheelEvent) => aoRolar(e)
    window.addEventListener('keydown', teclar)
    // O onWheel do React não permite impedir a rolagem da página.
    elemento?.addEventListener('wheel', rolar, { passive: false })
    return () => {
      window.removeEventListener('keydown', teclar)
      elemento?.removeEventListener('wheel', rolar)
    }
  }, [])

  const girar = (knob: Knob, giro: Giro) => () => acionar({ tipo: 'fms', knob, giro })

  return (
    <div className="mfd" data-testid="mfd" data-ligando={ligando} ref={moldura}>
      <svg viewBox="0 0 1000 680">
        <defs>
          <linearGradient id="mfd-corpo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a3d41" />
            <stop offset="1" stopColor="#26282b" />
          </linearGradient>
          <linearGradient id="mfd-tecla" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a4e53" />
            <stop offset="1" stopColor="#2b2e31" />
          </linearGradient>
        </defs>

        <rect className="corpo" x="1" y="1" width="998" height="678" rx="22" />
        <rect className="vao" x="32" y="26" width="816" height="576" rx="6" />

        {teclas.map((t, i) => {
          const centro = 40 + LARGURA_TECLA * (i + 0.5)
          const comando: Comando | null = t?.tecla ? { tipo: 'tecla', tecla: t.tecla } : null
          return (
            <Botao
              key={i}
              nome={t?.rotulo ?? `Tecla ${i + 1}`}
              desabilitado={!comando || t?.apagada}
              realcado={!!t?.tecla && t.tecla === realce}
              aoClicar={() => comando && acionar(comando)}
            >
              <rect className="tecla" x={centro - 26} y="620" width="52" height="38" rx="6" />
              <path className="gravura" d={`M${centro} 632 l7 13 h-14 z`} />
            </Botao>
          )
        })}

        <Botao nome="CLR" aoClicar={() => acionar({ tipo: 'clr' })}>
          <rect className="tecla" x="866" y="392" width="52" height="38" rx="6" />
          <text x="892" y="416">CLR</text>
        </Botao>
        <Botao nome="ENT" realcado={realce === 'ENT'} aoClicar={() => acionar({ tipo: 'ent' })}>
          <rect className="tecla" x="930" y="392" width="52" height="38" rx="6" />
          <text x="956" y="416">ENT</text>
        </Botao>

        <text x="924" y="474">FMS</text>
        <Botao
          nome="FMS grande"
          aoClicar={girar('grande', -1)}
          aoClicarDireito={girar('grande', 1)}
        >
          <KnobDesenhado raio={56} marcas={24} angulo={angulo.grande} />
        </Botao>
        <Botao
          nome="FMS pequeno"
          realcado={realce === 'FMS'}
          aoClicar={girar('pequeno', -1)}
          aoClicarDireito={girar('pequeno', 1)}
        >
          <KnobDesenhado raio={33} marcas={16} angulo={angulo.pequeno} />
        </Botao>
      </svg>
      <Tela visao={visao} teclas={teclas} coberta={ligando ? <InicioDoMfd /> : null} />
    </div>
  )
}

function KnobDesenhado(props: { raio: number; marcas: number; angulo: number }) {
  const { raio, marcas, angulo } = props
  return (
    <g transform="translate(924 546)">
      <circle className="knob" r={raio} />
      <g className="serrilha" style={{ transform: `rotate(${angulo}deg)` }}>
        {Array.from({ length: marcas }, (_, i) => (
          <line
            key={i}
            y1={-raio + 2}
            y2={-raio + 8}
            transform={`rotate(${(i * 360) / marcas})`}
            data-principal={i === 0}
          />
        ))}
      </g>
    </g>
  )
}
