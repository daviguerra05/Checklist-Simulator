import type { Checklist, Dados, Estado, Grupo, Linha, Local, Tecla } from './tipos'

// Perguntas sobre dados e estado, usadas por executar e por ver.

export function grupoDe<L extends Linha>(dados: Dados<L>, local: Local): Grupo<L> {
  const grupo = dados.grupos.find((g) => g.id === local.grupo)
  if (!grupo) throw new Error(`Grupo inexistente: ${local.grupo}`)
  return grupo
}

export function checklistDe<L extends Linha>(dados: Dados<L>, local: Local): Checklist<L> {
  const checklist = grupoDe(dados, local).checklists.find((c) => c.id === local.checklist)
  if (!checklist) throw new Error(`Checklist inexistente: ${local.checklist}`)
  return checklist
}

/** Fora da emergência, o campo GROUP só oferece grupos normais; dentro dela, só os de emergência. */
export function gruposDoCampo(dados: Dados, local: Local): readonly Grupo[] {
  const { emergencia } = grupoDe(dados, local)
  return dados.grupos.filter((g) => g.emergencia === emergencia)
}

export function indicesDosItens(checklist: Checklist): readonly number[] {
  return checklist.linhas.flatMap((linha, i) => (linha.tipo === 'item' ? [i] : []))
}

export function marcadosDe(estado: Estado, checklist: Checklist): readonly number[] {
  return estado.marcados[checklist.id] ?? []
}

export function completo(checklist: Checklist, marcados: readonly number[]): boolean {
  return indicesDosItens(checklist).every((i) => marcados.includes(i))
}

/** null no último checklist do grupo. */
export function proximoChecklist(dados: Dados, local: Local): Checklist | null {
  const { checklists } = grupoDe(dados, local)
  const atual = checklists.findIndex((c) => c.id === local.checklist)
  return checklists[atual + 1] ?? null
}

export function teclasDisponiveis(dados: Dados, estado: Estado): Record<Tecla, boolean> {
  const { aberta, sistemas, local, retorno } = estado
  const noChecklist = aberta && !sistemas
  return {
    CHKLIST: !noChecklist && dados.cartao === 'valido',
    CHECK: noChecklist && local.cursor.em === 'item',
    RETURN: noChecklist && retorno !== null,
    EXIT: noChecklist,
    EMERGCY: noChecklist && dados.grupos.some((g) => g.emergencia),
    SYSTEM: !sistemas,
    BACK: !!sistemas,
    STATUS: !!sistemas,
    ELEC: !!sistemas,
    FUEL: !!sistemas,
  }
}
