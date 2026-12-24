import { useState } from 'react'
import { mensagensCas } from '../dados'

const QUANTAS = 7

/** Busca pelo texto da mensagem, como no índice do QRH, e abre o procedimento no MFD. */
export function BuscaCas({ aoAbrir }: { aoAbrir: (checklist: string) => void }) {
  const [texto, setTexto] = useState('')
  const procurada = texto.trim().toUpperCase()
  const achadas = procurada
    ? mensagensCas
        .filter((m) => m.mensagem.includes(procurada))
        // Quem começa com o que foi digitado vem antes.
        .toSorted((a, b) => a.mensagem.indexOf(procurada) - b.mensagem.indexOf(procurada))
    : []

  return (
    <div className="busca-cas">
      <input
        type="search"
        placeholder="Mensagem CAS"
        aria-label="Mensagem CAS"
        value={texto}
        onChange={(e) => setTexto(e.currentTarget.value)}
      />
      {procurada && (
        <ul data-testid="achadas">
          {achadas.length === 0 && <li>Nenhuma mensagem com esse texto no QRH.</li>}
          {achadas.slice(0, QUANTAS).map((m) => (
            <li key={m.mensagem}>
              {m.checklist === null ? (
                <span data-nivel={m.nivel}>
                  {m.mensagem} <small>Crew awareness: sem procedimento</small>
                </span>
              ) : (
                <button
                  type="button"
                  data-nivel={m.nivel}
                  onClick={() => {
                    setTexto('')
                    aoAbrir(m.checklist!)
                  }}
                >
                  {m.mensagem} <small>{m.fonte.pagina}</small>
                </button>
              )}
            </li>
          ))}
          {achadas.length > QUANTAS && <li>Mais {achadas.length - QUANTAS}. Digite mais letras.</li>}
        </ul>
      )}
    </div>
  )
}
