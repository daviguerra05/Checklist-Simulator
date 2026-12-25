import { nomeDoControle } from '../dados'
import type { Cabine } from '../motor/tipos'
import { eletrico } from './eletrico'
import { Esquema } from './Esquema'
import './sistemas.css'
import { diferencas, explicar, SISTEMAS, sistemaDe } from './sistemas'
import type { Mudanca } from './useSistema'

type Props = { mudanca: Mudanca; cabine: Cabine; aoFechar: () => void }

/** Mostra o sistema no estado atual da cabine e o que mudou com o último gesto. */
export function JanelaDoSistema({ mudanca, cabine, aoFechar }: Props) {
  const { controle, posicao, antes } = mudanca
  const sistema = sistemaDe(controle)
  if (!sistema) return null
  const { nome, ler } = SISTEMAS[sistema]
  const nos = ler(cabine)
  const novidades = diferencas(ler(antes), nos)
  const explicacao = explicar(controle, posicao)

  return (
    <section className="sistema" data-testid="sistema" data-sistema={sistema} aria-label={nome}>
      <header>
        <b>{nome}</b>
        <span>
          {nomeDoControle(controle)}: {posicao}
        </span>
        <button
          type="button"
          aria-label="Fechar a janela do sistema"
          onClick={(e) => {
            e.currentTarget.blur()
            aoFechar()
          }}
        >
          ×
        </button>
      </header>
      <Esquema sistema={sistema} nos={nos} mudaram={novidades.map(([n]) => n)} emergencia={eletrico(cabine).emergencia} />
      <div className="sistema-texto" aria-live="polite">
        <p>{explicacao?.texto}</p>
        {novidades.length > 0 ? (
          <ul data-testid="mudancas">
            {novidades.map(([n, valor]) => (
              <li key={n}>
                {n}: <b>{valor}</b>
              </li>
            ))}
          </ul>
        ) : (
          <p className="sem-mudanca">Nada muda no esquema agora.</p>
        )}
        {explicacao && (
          <small>
            {explicacao.fonte.doc}, {explicacao.fonte.pagina}
            {explicacao.fonte.bloco === 'G3000' && ' (página do G3000, a conferir)'}
          </small>
        )}
      </div>
    </section>
  )
}
