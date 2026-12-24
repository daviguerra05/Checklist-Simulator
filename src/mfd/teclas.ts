import type { Tecla, Visao } from '../motor/tipos'

export type TeclaDaTela = {
  readonly rotulo: string
  /** Ausente nas teclas de outras páginas do MFD, que o simulador não abre. */
  readonly tecla?: Tecla
  readonly apagada: boolean
}

/** Rótulos das 12 teclas, na ordem da moldura. null: tecla sem função na página. */
export function teclasDaTela(visao: Visao): readonly (TeclaDaTela | null)[] {
  const outra = (rotulo: string): TeclaDaTela => ({ rotulo, apagada: false })
  const doChecklist = (tecla: Tecla, rotulo: string = tecla): TeclaDaTela => ({
    rotulo,
    tecla,
    apagada: !visao.teclas[tecla],
  })

  const posicoes: Record<number, TeclaDaTela> = visao.pagina
    ? {
        1: outra('SYSTEM'),
        6: doChecklist('CHECK', visao.pagina.rotuloCheck),
        7: doChecklist('RETURN'),
        11: doChecklist('EXIT'),
        12: doChecklist('EMERGCY'),
      }
    : {
        1: outra('SYSTEM'),
        3: outra('MAP'),
        10: outra('DCLTR'),
        11: outra('SHW CHRT'),
        12: doChecklist('CHKLIST'),
      }

  return Array.from({ length: 12 }, (_, i) => posicoes[i + 1] ?? null)
}
