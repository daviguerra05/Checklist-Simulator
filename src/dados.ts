import beforeStart from '../conteudo/before-start.json'
import { esquemaChecklist, type LinhaCadastrada } from '../conteudo/esquema'
import type { Dados } from './motor/tipos'

export const dados: Dados<LinhaCadastrada> = {
  cartao: 'valido',
  grupos: [
    {
      id: 'normal',
      nome: 'Normal', // Como no guia Garmin 190-00728-04, p. 605.
      emergencia: false,
      checklists: [esquemaChecklist.parse(beforeStart)],
    },
  ],
  // Os painéis entram na fase 3.
  controles: {},
}
