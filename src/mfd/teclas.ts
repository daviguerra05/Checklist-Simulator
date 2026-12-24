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
  const doMotor = (tecla: Tecla, rotulo: string = tecla): TeclaDaTela => ({
    rotulo,
    tecla,
    apagada: !visao.teclas[tecla],
  })

  // Posições nas figuras 1-14, 1-15, 3-3 e 8-129 do guia Garmin 190-00728-04.
  const porPosicao = (): Record<number, TeclaDaTela> => {
    if (visao.sistemas) {
      return {
        1: outra('ENG SET'),
        2: outra('LFE'),
        4: doMotor('STATUS'),
        5: outra('ECS'),
        6: doMotor('ELEC'),
        7: doMotor('FUEL'),
        8: outra('ICEPROT'),
        10: outra('ENG MNT'),
        11: doMotor('BACK'),
        12: doMotor('CHKLIST'),
      }
    }
    if (visao.pagina) {
      return {
        1: doMotor('SYSTEM'),
        6: doMotor('CHECK', visao.pagina.rotuloCheck),
        7: doMotor('RETURN'),
        11: doMotor('EXIT'),
        12: doMotor('EMERGCY'),
      }
    }
    return {
      1: doMotor('SYSTEM'),
      3: outra('MAP'),
      10: outra('DCLTR'),
      11: outra('SHW CHRT'),
      12: doMotor('CHKLIST'),
    }
  }

  const posicoes = porPosicao()
  return Array.from({ length: 12 }, (_, i) => posicoes[i + 1] ?? null)
}
