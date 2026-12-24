import { useReducer } from 'react'
import { Cabine } from './cabine/Cabine'
import { cabineInicial, dados, paineis } from './dados'
import { Mfd } from './mfd/Mfd'
import { estadoInicial, executar } from './motor/motor'
import type { Comando, Estado } from './motor/tipos'
import { ver } from './motor/ver'

const reduzir = (estado: Estado, comando: Comando) => executar(dados, estado, comando)

export function App() {
  const [estado, enviar] = useReducer(reduzir, null, () => estadoInicial(dados, cabineInicial))

  return (
    <>
      <main className="posto">
        <Cabine
          paineis={paineis}
          posicoes={estado.cabine}
          aoMover={(controle, posicao) => enviar({ tipo: 'mover', controle, posicao })}
        />
        <div className="posto-mfd">
          <Mfd visao={ver(dados, estado)} enviar={enviar} />
          <p className="ajuda">
            Cabine: clique no painel para ampliar, fora dele ou Esc para voltar · Botão esquerdo do
            mouse gira para a esquerda, direito para a direita
            <br />
            MFD: roda do mouse gira o FMS pequeno, Shift + roda o grande · Enter: ENT · Backspace:
            CLR
          </p>
        </div>
      </main>
      <footer className="aviso">somente para estudo, não usar em voo</footer>
    </>
  )
}
