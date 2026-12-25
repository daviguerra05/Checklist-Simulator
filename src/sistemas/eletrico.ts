import type { Cabine } from '../motor/tipos'
import { apertado, emVoo, girando, no, type Nos } from './tipos'

export type Fonte = 'BATT' | 'GPU' | 'GEN 1' | 'GEN 2'

export type Eletrico = {
  readonly gen1: boolean
  readonly gen2: boolean
  readonly gpu: boolean
  /** Fonte de cada barramento. null: sem energia. */
  readonly dc1: Fonte | null
  readonly dc2: Fonte | null
  readonly central: Fonte | null
  readonly emer: Fonte | null
  readonly shed: Fonte | null
  readonly batt1: boolean
  readonly batt2: boolean
  /** Baterias ligadas direto na EMERGENCY BUS, com as DC BUS isoladas. */
  readonly emergencia: boolean
}

/**
 * Quem alimenta cada barramento, conforme as figuras do POH-2761, 6-04-40 (bloco ALL): baterias (p. 4),
 * normal (p. 5), GPU (p. 6), um gerador (p. 8 e 9) e emergência elétrica (p. 10).
 * Com uma bateria só, o manual não traz figura: aparece apenas a ligação que a própria chave faz.
 */
export function eletrico(cabine: Cabine): Eletrico {
  const batt1 = cabine['batt-1'] === 'ON'
  const batt2 = cabine['batt-2'] === 'ON'
  const naLinha = (m: 1 | 2) => girando(cabine, m) && cabine[`gen-${m}`] === 'AUTO'
  const gpu = apertado(cabine, 'gpu') && !emVoo(cabine)
  // Com a GPU na linha, o gerador só entra depois que ela sai (6-04-40, p. 1).
  const gen1 = !gpu && naLinha(1)
  const gen2 = !gpu && naLinha(2)
  const forcada = apertado(cabine, 'elec-emer')
  const tie1 = cabine['bus-tie'] !== '1 OPEN'
  const tie2 = cabine['bus-tie'] !== '2 OPEN'
  const bateria1 = batt1 ? 'BATT' : null
  const bateria2 = batt2 ? 'BATT' : null

  const base = { gen1, gen2, gpu, batt1, batt2, emergencia: forcada }
  const comEmer = (dc1: Fonte | null) => (forcada ? 'BATT' : (dc1 ?? bateria1))

  if (gpu) {
    const dc1 = tie1 ? 'GPU' : null
    const dc2 = tie2 ? 'GPU' : null
    return { ...base, dc1, dc2, central: 'GPU', shed: dc2, emer: comEmer(dc1) }
  }
  if (gen1 && gen2) {
    return {
      ...base,
      dc1: 'GEN 1',
      dc2: 'GEN 2',
      central: tie2 ? 'GEN 2' : 'GEN 1',
      shed: 'GEN 2',
      emer: comEmer('GEN 1'),
    }
  }
  if (gen1) {
    const central = tie1 ? 'GEN 1' : bateria2
    const dc2 = tie1 && tie2 ? 'GEN 1' : null
    return { ...base, dc1: 'GEN 1', dc2, central, shed: null, emer: comEmer('GEN 1') }
  }
  if (gen2) {
    const central = tie2 ? 'GEN 2' : bateria2
    const dc1 = tie1 && tie2 ? 'GEN 2' : null
    return { ...base, dc1, dc2: 'GEN 2', central, shed: null, emer: comEmer(dc1) }
  }

  const emergencia = forcada || (emVoo(cabine) && (batt1 || batt2))
  if (emergencia) {
    return { ...base, emergencia, dc1: null, dc2: null, central: bateria2, shed: null, emer: 'BATT' }
  }
  const asDuas = batt1 && batt2
  return {
    ...base,
    dc1: asDuas && tie1 ? 'BATT' : null,
    dc2: asDuas && tie2 ? 'BATT' : null,
    central: bateria2,
    shed: null,
    emer: bateria1,
  }
}

/** Valores nominais: 24 V nas baterias (POH 6-04-15, p. 1) e 28 V nas demais (guia Garmin, p. 110). */
const VOLTS: Record<Fonte, string> = {
  BATT: '24 V',
  GPU: '28 V',
  'GEN 1': '28 V',
  'GEN 2': '28 V',
}
const bus = (fonte: Fonte | null) => no(fonte !== null, fonte ? VOLTS[fonte] : 'sem energia')

export function nosEletricos(cabine: Cabine): Nos {
  const e = eletrico(cabine)
  const ligada = (sim: boolean) => (sim ? 'ligada' : 'desligada')
  return {
    'BATT 1': no(e.batt1, ligada(e.batt1)),
    'BATT 2': no(e.batt2, ligada(e.batt2)),
    GPU: no(e.gpu, e.gpu ? '28 V' : 'desligada'),
    'GEN 1': no(e.gen1, e.gen1 ? '28 V' : 'OFF BUS'),
    'GEN 2': no(e.gen2, e.gen2 ? '28 V' : 'OFF BUS'),
    'EMER BUS': bus(e.emer),
    'CENTRAL BUS': bus(e.central),
    'DC BUS 1': bus(e.dc1),
    'DC BUS 2': bus(e.dc2),
    'SHED BUS': bus(e.shed),
    // Direto na bateria, sempre com energia (6-04-40, p. 1).
    'HOT BUS 1': bus(e.batt1 && e.emer ? e.emer : 'BATT'),
    'HOT BUS 2': bus(e.batt2 && e.central ? e.central : 'BATT'),
  }
}

export type Telas = { readonly pfd1: boolean; readonly mfd: boolean; readonly pfd2: boolean }

/**
 * PFD 1 na EMERGENCY BUS, PFD 2 na DC BUS 2 e MFD em qualquer uma das duas DC BUS. No QRH-2658 rev. 12,
 * o PFD 2 cai com DC BUS 2 OFF (EAP4-15), o MFD não cai com nenhuma das duas sozinha (EAP4-13 e 15), e
 * os dois apagam na emergência elétrica (EAP4-7).
 */
export function telasEnergizadas(cabine: Cabine): Telas {
  const { emer, dc1, dc2 } = eletrico(cabine)
  return { pfd1: emer !== null, mfd: dc1 !== null || dc2 !== null, pfd2: dc2 !== null }
}
