import type { Cabine } from '../motor/tipos'
import { eletrico } from './eletrico'
import { apertado, emVoo, girando, no, type No, type Nos } from './tipos'

const MOTORES = [1, 2] as const
const porMotor = (nome: string, valor: (m: 1 | 2) => No): Nos =>
  Object.fromEntries(MOTORES.map((m) => [`${nome} ${m}`, valor(m)]))

const motor = (cabine: Cabine) => (m: 1 | 2) => {
  const gira = girando(cabine, m)
  return no(gira, gira ? 'girando' : 'parado')
}

/** POH-2761, 6-02-10 e 6-02-15 (blocos ALL). As duas linhas se comunicam: uma sangria serve as duas. */
export function nosPneumaticos(cabine: Cabine): Nos {
  const escolhida = (m: 1 | 2) => ['BOTH', String(m)].includes(cabine.bleed ?? '')
  const aberta = (m: 1 | 2) => escolhida(m) && girando(cabine, m)
  const fluxo = aberta(1) || aberta(2)
  const ram = cabine.bleed === 'OFF VENT' && emVoo(cabine)
  return {
    ...porMotor('ENGINE', motor(cabine)),
    ...porMotor('PRSOV', (m) =>
      no(aberta(m), aberta(m) ? 'aberta' : escolhida(m) ? 'espera o motor' : 'fechada'),
    ),
    COCKPIT: no(fluxo, fluxo ? 'com sangria' : ram ? 'ar externo' : 'sem sangria'),
    CABIN: no(fluxo, fluxo ? 'com sangria' : ram ? 'ar externo' : 'sem sangria'),
    'RAM AIR': no(ram, ram ? 'aberta' : 'fechada'),
    'OUTFLOW VALVE': outflow(cabine),
  }
}

function outflow(cabine: Cabine): No {
  if (apertado(cabine, 'dump')) return no(true, 'abre: DUMP')
  if (cabine['press-mode'] !== 'MAN') return no(true, 'automática')
  if (cabine['cabin-alt'] === 'UP') return no(true, 'abrindo')
  if (cabine['cabin-alt'] === 'DN') return no(true, 'fechando')
  return no(true, 'manual')
}

/** POH-2761, 6-09-10 (bloco ALL): booster alimentada pela EMERGENCY BUS; a ejetora não usa eletricidade. */
export function nosDeCombustivel(cabine: Cabine): Nos {
  const comEnergia = eletrico(cabine).emer !== null
  const xfr = apertado(cabine, 'fuel-xfr')
  return {
    ...porMotor('PUMP', (m) => {
      const chave = cabine[`fuel-pump-${m}`]
      if (chave === 'OFF') return no(false, 'desligada')
      if (!comEnergia) return no(false, 'sem energia')
      return chave === 'ON' ? no(true, 'ligada') : no(false, 'automática')
    }),
    ...porMotor('SOV', (m) => {
      const fechada = apertado(cabine, `shutoff-${m}`)
      return no(!fechada, fechada ? 'fechada' : 'aberta')
    }),
    ...porMotor('ENGINE', motor(cabine)),
    XFR: no(xfr, xfr ? 'aberta' : 'fechada'),
  }
}

/** POH-2761, 6-11-05 e 6-11-10. */
export function nosDeGelo(cabine: Cabine): Nos {
  const { gen1, gen2 } = eletrico(cabine)
  const geradores = Number(gen1) + Number(gen2)
  const ligada = (chave: string) => cabine[chave] === 'ON'
  const paraBrisa = (m: 1 | 2): No => {
    if (!ligada(`wshld-${m}`)) return no(false, 'desligado')
    if (geradores === 2) return no(true, 'aquecendo')
    if (geradores === 0) return no(false, 'selecionado')
    return m === 1 ? no(true, 'só metade') : no(false, 'sem prioridade')
  }
  const comSangria = girando(cabine, 1) || girando(cabine, 2)
  const boots = ligada('wingstab')
  const ads = cabine['ads-aoa'] ?? 'OFF'
  return {
    ...porMotor('WSHLD', paraBrisa),
    ...porMotor('ENG', (m) => {
      if (!ligada(`ice-eng-${m}`)) return no(false, 'desligado')
      return girando(cabine, m) ? no(true, 'com ar quente') : no(false, 'espera o motor')
    }),
    WINGSTAB: boots
      ? no(comSangria, comSangria ? 'em ciclo' : 'espera o motor')
      : no(false, 'desligado'),
    'ADS/AOA': no(ads === 'ON', { OFF: 'desligado', AUTO: 'automático', ON: 'aquecendo' }[ads] ?? ads),
  }
}

/** POH-2761, 6-10-10. O motor da bomba fica na CENTRAL BUS (6-04-35, p. 1). */
export function nosHidraulicos(cabine: Cabine): Nos {
  const knob = cabine['hyd-pump']
  const comEnergia = eletrico(cabine).central !== null
  const bomba = (): No => {
    if (knob === 'OFF') return no(false, 'desligada')
    if (!comEnergia) return no(false, 'sem energia')
    return knob === 'ON' ? no(true, 'contínua') : no(true, 'automática')
  }
  const freio = cabine['parking-brake'] === 'SET'
  const pressao = bomba().ativo
  return {
    'HYD PUMP': bomba(),
    'LANDING GEAR': no(pressao, emVoo(cabine) ? 'comando UP' : 'comando DN'),
    'MAIN BRAKE': no(pressao, pressao ? 'com a bomba' : 'só acumulador'),
    'EMER/PRKG BRAKE': no(freio, freio ? 'aplicado' : 'solto'),
  }
}
