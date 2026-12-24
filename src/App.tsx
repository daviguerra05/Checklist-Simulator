import { useReducer } from 'react'
import { cabineInicial, dados } from './dados'
import { Mfd } from './mfd/Mfd'
import { estadoInicial, executar } from './motor/motor'
import type { Comando, Estado } from './motor/tipos'
import { ver } from './motor/ver'

const reduzir = (estado: Estado, comando: Comando) => executar(dados, estado, comando)

export function App() {
  const [estado, enviar] = useReducer(reduzir, null, () => estadoInicial(dados, cabineInicial))

  return (
    <>
      <main className="cabine">
        <Mfd visao={ver(dados, estado)} enviar={enviar} />
        <p className="ajuda">
          Roda do mouse: FMS pequeno · Shift + roda: FMS grande · Clique gira, clique direito volta ·
          Enter: ENT · Backspace: CLR
        </p>
      </main>
      <footer className="aviso">somente para estudo, não usar em voo</footer>
    </>
  )
}
