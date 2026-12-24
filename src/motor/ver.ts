import {
  checklistDe,
  completo,
  grupoDe,
  gruposDoCampo,
  marcadosDe,
  proximoChecklist,
  teclasDisponiveis,
} from './consultas'
import type { Cor, Dados, Estado, Linha, TipoLinha, Visao } from './tipos'

// Guia Garmin 190-00728-04 Rev. A, p. 604. O guia não define os demais tipos de linha.
const COR_DA_LINHA: Partial<Record<TipoLinha, Cor>> = {
  nota: 'cinza',
  caution: 'amarelo',
  warning: 'vermelho',
  // Texto corrido em branco: figura 8-131, p. 606.
  condicao: 'branco',
  decisao: 'branco',
  espera: 'branco',
  texto: 'branco',
  tabela: 'branco',
  fim: 'branco',
  remissao: 'cinza',
}

/** Calcula o que a tela mostra. */
export function ver<L extends Linha>(dados: Dados<L>, estado: Estado): Visao<L> {
  const teclas = teclasDisponiveis(dados, estado)
  const sinotico = estado.sistemas?.sinotico ?? null
  return {
    teclas,
    sistemas: estado.sistemas !== null,
    sinotico,
    pagina: estado.aberta && !sinotico ? verPagina(dados, estado) : null,
  }
}

function verPagina<L extends Linha>(dados: Dados<L>, estado: Estado): Visao<L>['pagina'] {
  const { local } = estado
  const { cursor } = local
  const grupo = grupoDe(dados, local)
  const checklist = checklistDe(dados, local)
  const marcados = marcadosDe(estado, checklist)
  const grupoEmVista = cursor.em === 'grupo' ? gruposDoCampo(dados, local)[cursor.opcao] : grupo
  const checklistEmVista = cursor.em === 'checklist' ? grupo.checklists[cursor.opcao] : checklist

  return {
    grupo: { nome: (grupoEmVista ?? grupo).nome, selecionado: cursor.em === 'grupo' },
    checklist: {
      nome: (checklistEmVista ?? checklist).nome,
      selecionado: cursor.em === 'checklist',
    },
    linhas: checklist.linhas.map((linha, i) => {
      const marcada = marcados.includes(i)
      const selecionada = cursor.em === 'item' && cursor.linha === i
      const corDoItem: Cor = selecionada ? 'branco' : marcada ? 'verde' : 'azul-claro'
      const cor = linha.tipo === 'item' ? corDoItem : (COR_DA_LINHA[linha.tipo] ?? null)
      return { linha, marcada, selecionada, cor }
    }),
    rotuloCheck: cursor.em === 'item' && marcados.includes(cursor.linha) ? 'UNCHECK' : 'CHECK',
    mensagem: completo(checklist, marcados)
      ? { texto: '*Checklist Finished*', cor: 'verde' }
      : cursor.em === 'fim'
        ? { texto: '*CHECKLIST NOT FINISHED*', cor: 'amarelo' }
        : null,
    fim: {
      texto: proximoChecklist(dados, local) ? 'GO TO NEXT CHECKLIST?' : 'EXIT CHECKLISTS?',
      selecionado: cursor.em === 'fim',
    },
  }
}
