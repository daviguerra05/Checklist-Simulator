import { type Configuracao, INTERVALO_MAXIMO } from './configuracao'

type Props = {
  configuracao: Configuracao
  aoMudar: (parte: Partial<Configuracao>) => void
}

export function BarraDeConfiguracao({ configuracao, aoMudar }: Props) {
  const { destaque, sinoticos, intervalo } = configuracao
  return (
    <footer className="configuracoes" aria-label="Configurações">
      <Chave
        descricao="Destaque visual de painéis"
        nome="Cockpit Flow"
        ligada={destaque}
        aoMudar={(destaque) => aoMudar({ destaque })}
      />
      <Chave
        descricao="Janelas explicativas de sistemas"
        nome="Synoptic"
        ligada={sinoticos}
        aoMudar={(sinoticos) => aoMudar({ sinoticos })}
      />
      <label className="intervalo">
        <span>
          Intervalo<span className="longo"> da Demonstração</span>
        </span>
        <input
          type="range"
          min="0"
          max={INTERVALO_MAXIMO}
          step="1"
          value={intervalo}
          aria-valuetext={`${intervalo} segundos`}
          onChange={(e) => aoMudar({ intervalo: Number(e.currentTarget.value) })}
          // Devolve as setas e o Enter ao MFD.
          onPointerUp={(e) => e.currentTarget.blur()}
        />
        <output>{intervalo} s</output>
      </label>
      <span className="aviso">somente para estudo, não usar em voo</span>
    </footer>
  )
}

type PropsDaChave = {
  /** Some na tela estreita. */
  descricao: string
  nome: string
  ligada: boolean
  aoMudar: (ligada: boolean) => void
}

function Chave({ descricao, nome, ligada, aoMudar }: PropsDaChave) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligada}
      aria-label={`${descricao} (${nome})`}
      onClick={(e) => {
        e.currentTarget.blur()
        aoMudar(!ligada)
      }}
    >
      <i />
      <span>
        <span className="longo">{descricao}: </span>
        {nome}
      </span>
      <b>{ligada ? 'ON' : 'OFF'}</b>
    </button>
  )
}
