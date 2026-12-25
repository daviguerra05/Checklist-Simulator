# Conferência dos sistemas

Marque cada texto que bate com a página do POH-2761 rev. 26. `#` vale para os lados 1 e 2.
Os do bloco G3000 pedem mais atenção: a página não foi escrita para o G1000.

## Elétrico

| Visto | Controle | Posição | Explicação | Página | Bloco |
| --- | --- | --- | --- | --- | --- |
| [ ] | batt-1 | ON | Liga a HOT BATT BUS 1 à EMERGENCY BUS. Com as duas baterias ligadas no solo, elas alimentam tudo, menos a SHED BUS. | 6-04-40, p. 4 | ALL |
| [ ] | batt-1 | OFF | Separa a bateria 1 da EMERGENCY BUS. Sem outra fonte, só as HOT BATT BUS ficam com energia. | 6-04-40, p. 1 | ALL |
| [ ] | batt-2 | ON | Liga a HOT BATT BUS 2 à CENTRAL BUS. É a bateria que dá energia para a partida. | 6-04-40, p. 4 e 11 | ALL |
| [ ] | batt-2 | OFF | Separa a bateria 2 da CENTRAL BUS. Sem outra fonte, só as HOT BATT BUS ficam com energia. | 6-04-40, p. 1 | ALL |
| [ ] | gpu | PUSHED IN | Liga a fonte externa à CENTRAL BUS. Ela alimenta todos os barramentos, inclusive a SHED BUS. | 6-04-40, p. 6 | ALL |
| [ ] | gpu | PUSHED OUT | Separa a fonte externa da CENTRAL BUS. Só então os geradores podem entrar. | 6-04-40, p. 1 | ALL |
| [ ] | gen-# | AUTO | Com o motor girando, liga o gerador # à DC BUS #. | 6-04-05, p. 2 | G3000 |
| [ ] | gen-# | OFF | Tira o gerador # da linha. Em voo, o outro assume os barramentos e a SHED BUS é desligada. | 6-04-40, p. 2, 8 e 9 | ALL |
| [ ] | bus-tie | AUTO | Se uma fonte falhar, as bus ties unem as duas redes sozinhas. | 6-04-00, p. 2 | ALL |
| [ ] | bus-tie | 1 OPEN | Abre a BTC1 e isola a DC BUS 1 da CENTRAL BUS. | 6-04-05, p. 3 | G3000 |
| [ ] | bus-tie | 2 OPEN | Abre a BTC2 e isola a DC BUS 2 da CENTRAL BUS. | 6-04-05, p. 3 | G3000 |
| [ ] | elec-emer | PUSHED IN | Liga as baterias direto à EMERGENCY BUS, sem depender da transferência automática. | 6-04-05, p. 3 | G3000 |
| [ ] | elec-emer | PUSHED OUT | A distribuição volta a seguir a lógica automática. | 6-04-05, p. 3 | G3000 |
| [ ] | start-stop-# | START | Inicia a partida do motor #. Depois dela, o gerador # entra na linha sozinho, se a GPU não estiver ligada. | 6-04-15, p. 2 | G3000 |
| [ ] | start-stop-# | RUN | Posição normal com o motor em funcionamento. | 6-05-05, p. 3 | G3000 |
| [ ] | start-stop-# | STOP | Comanda o FADEC a cortar o motor #, com a manete em IDLE. O gerador # sai da linha. | 6-05-05, p. 3 | G3000 |

## Ar e pressurização

| Visto | Controle | Posição | Explicação | Página | Bloco |
| --- | --- | --- | --- | --- | --- |
| [ ] | bleed | 1 | Usa só a sangria do motor 1. Uma linha sozinha dá conta da pressurização. | 6-02-10, p. 1 | ALL |
| [ ] | bleed | 2 | Usa só a sangria do motor 2. Uma linha sozinha dá conta da pressurização. | 6-02-10, p. 1 | ALL |
| [ ] | bleed | OFF VENT | Fecha as duas PRSOV. Em voo, abre a entrada de ar externo para ventilação de emergência. | 6-02-15, p. 6 | ALL |
| [ ] | bleed | BOTH | Usa a sangria dos dois motores, em dois caminhos independentes. | 6-02-10, p. 1 | ALL |
| [ ] | dump | PUSHED IN | Abre a outflow valve para despressurizar rápido e desliga os recirculation fans. | 6-02-05, p. 5 | G3000 |
| [ ] | dump | PUSHED OUT | Encerra o DUMP: o sistema volta ao normal. | 6-02-05, p. 5 | G3000 |
| [ ] | press-mode | AUTO | A pressurização se controla sozinha. | 6-02-05, p. 5 | G3000 |
| [ ] | press-mode | MAN | O piloto controla a outflow valve pela chave CABIN ALT. | 6-02-05, p. 5 | G3000 |
| [ ] | cabin-alt | UP | Abre a outflow valve aos poucos: a altitude da cabine sobe. Só funciona com PRESN MODE em MAN. | 6-02-05, p. 5 | G3000 |
| [ ] | cabin-alt | DN | Fecha a outflow valve aos poucos: a altitude da cabine desce. Só funciona com PRESN MODE em MAN. | 6-02-05, p. 5 | G3000 |

## Combustível

| Visto | Controle | Posição | Explicação | Página | Bloco |
| --- | --- | --- | --- | --- | --- |
| [ ] | fuel-pump-# | ON | Liga a bomba elétrica (booster) do tanque #. | 6-09-05, p. 1 | G3000 |
| [ ] | fuel-pump-# | AUTO | A booster entra na partida ou se a ejetora falhar. No normal, a ejetora alimenta o motor sem eletricidade. | 6-09-10, p. 4 | ALL |
| [ ] | fuel-pump-# | OFF | Desliga a booster #. Com o motor girando, a bomba ejetora não depende de eletricidade. | 6-09-10, p. 4 | ALL |
| [ ] | fuel-xfr | PUSHED IN | Abre a válvula entre as asas para corrigir o desbalanceamento, por gravidade. | 6-09-10, p. 4 | ALL |
| [ ] | fuel-xfr | PUSHED OUT | Fecha a válvula entre as asas. | 6-09-05, p. 1 | G3000 |
| [ ] | shutoff-# | PUSHED IN | Fecha a válvula de corte: o combustível não chega mais à zona de fogo do motor #. | 6-09-10, p. 6 | ALL |
| [ ] | shutoff-# | PUSHED OUT | A válvula de corte fica aberta, como no normal. | 6-09-10, p. 6 | ALL |

## Proteção contra gelo

| Visto | Controle | Posição | Explicação | Página | Bloco |
| --- | --- | --- | --- | --- | --- |
| [ ] | wshld-# | ON | Aquece o para-brisa # entre 35 °C e 43 °C. Com um gerador só, aquece metade do lado esquerdo. | 6-11-10, p. 9 | G3000 |
| [ ] | wshld-# | OFF | Desliga o aquecimento do para-brisa #. | 6-11-05, p. 2 | G3000 |
| [ ] | ads-aoa | OFF | Desliga o aquecimento das sondas. | 6-11-05, p. 2 | G3000 |
| [ ] | ads-aoa | AUTO | O aquecimento das sondas funciona sozinho. | 6-11-05, p. 2 | G3000 |
| [ ] | ads-aoa | ON | Liga o aquecimento das sondas. | 6-11-05, p. 2 | G3000 |
| [ ] | ice-eng-# | ON | Leva ar quente do motor # à própria entrada de ar. Um motor não supre o outro. | 6-11-10, p. 7 | G3000 |
| [ ] | ice-eng-# | OFF | Desliga o anti-ice do motor #. | 6-11-05, p. 2 | G3000 |
| [ ] | wingstab | ON | Infla os boots em ciclos de 60 s: estabilizador, asa externa e asa interna, 6 s cada. | 6-11-10, p. 3 | G3000 |
| [ ] | wingstab | OFF | Encerra o ciclo dos boots. | 6-11-10, p. 3 | G3000 |

## Hidráulico

| Visto | Controle | Posição | Explicação | Página | Bloco |
| --- | --- | --- | --- | --- | --- |
| [ ] | hyd-pump | OFF | Desliga a bomba elétrica, única fonte de pressão do sistema. | 6-10-05, p. 1 | G3000 |
| [ ] | hyd-pump | AUTO | A bomba liga e desliga conforme a demanda de pressão. | 6-10-10, p. 3 | G3000 |
| [ ] | hyd-pump | ON | A bomba funciona sem parar, fora da lógica automática. | 6-10-05, p. 1 | G3000 |
| [ ] | ldg-gear | UP | A pressão hidráulica recolhe o trem. | 6-10-10, p. 2 | G3000 |
| [ ] | ldg-gear | DN | A pressão hidráulica baixa o trem. | 6-10-10, p. 2 | G3000 |
| [ ] | parking-brake | SET | O freio de emergência e estacionamento usa a pressão guardada no acumulador. | 6-10-10, p. 2 | G3000 |
| [ ] | parking-brake | RELEASED | Solta o freio de emergência e estacionamento. | 6-10-10, p. 2 | G3000 |

## Chave que cada item do QRH pede

Ligação feita entre o texto do item e a chave da cabine. `#` é o lado afetado.

| Visto | Item | Chave e posição |
| --- | --- | --- |
| [ ] | ADS/AOA Knob: ON | ads-aoa ON |
| [ ] | AIR COND MODE Switch: MAN | air-mode MAN |
| [ ] | AIR COND MODE Switch: OFF | air-mode OFF |
| [ ] | AIR COND TEMP Switch: COLD FOR 15 SECONDS | air-temp C |
| [ ] | AIR COND TEMP Switch: COLD FOR 5 SECONDS | air-temp C |
| [ ] | Affected ENG Switch: OFF, THEN ON | ice-eng-# OFF, ice-eng-# ON |
| [ ] | Affected ENG Switch: OFF | ice-eng-# OFF |
| [ ] | Affected ENG Switch: ON | ice-eng-# ON |
| [ ] | Affected SHUTOFF Button: PUSH IN | shutoff-# PUSHED IN |
| [ ] | Affected WSHLD Switch: OFF | wshld-# OFF |
| [ ] | Associated BATT Switch: OFF, THEN ON | batt-# OFF, batt-# ON |
| [ ] | Associated BATT Switch: ON | batt-# ON |
| [ ] | Associated FUEL PUMP Switch: OFF | fuel-pump-# OFF |
| [ ] | Associated FUEL PUMP Switch: ON | fuel-pump-# ON |
| [ ] | Associated GEN Switch: OFF, THEN AUTO | gen-# OFF, gen-# AUTO |
| [ ] | Associated GEN Switch: OFF | gen-# OFF |
| [ ] | Associated Thrust Lever: ADVANCE AS REQUIRED | thrust-# (conforme o voo) |
| [ ] | Associated Thrust Lever: IDLE | thrust-# IDLE |
| [ ] | Associated Thrust Lever: REDUCE | thrust-# (conforme o voo) |
| [ ] | Associated WSHLD Switch: OFF | wshld-# OFF |
| [ ] | Autopilot: AS REQUIRED | afcs-ap (conforme o voo) |
| [ ] | BATT 1 & 2 Switches: OFF | batt-1 OFF, batt-2 OFF |
| [ ] | BATT 1 & 2 Switches: ON | batt-1 ON, batt-2 ON |
| [ ] | BATT 2 Switch: OFF | batt-2 OFF |
| [ ] | BATT 2 Switch: ON | batt-2 ON |
| [ ] | BLEED Knob: 1 | bleed 1 |
| [ ] | BLEED Knob: 2 | bleed 2 |
| [ ] | BLEED Knob: BOTH | bleed BOTH |
| [ ] | BLEED Knob: OFF VENT | bleed OFF VENT |
| [ ] | BLEED Knob: UNAFFECTED SIDE | bleed (conforme o voo) |
| [ ] | BOTTLE Switch: DISCH | bottle DISCH |
| [ ] | BUS TIE Knob: 1 OPEN | bus-tie 1 OPEN |
| [ ] | BUS TIE Knob: 2 OPEN | bus-tie 2 OPEN |
| [ ] | BUS TIE Knob: AUTO | bus-tie AUTO |
| [ ] | Both WSHLD Switch: OFF, THEN ON | wshld-1 OFF, wshld-2 OFF, wshld-1 ON, wshld-2 ON |
| [ ] | CABIN ALT Switch: AS REQUIRED | cabin-alt (conforme o voo) |
| [ ] | CABIN ALT Switch: HOLD UP FOR 15 SECONDS | cabin-alt UP |
| [ ] | CABIN ALT Switch: UP | cabin-alt UP |
| [ ] | DN LCK REL Button: PRESS | dn-lck-rel PUSHED IN |
| [ ] | DUMP Button: PUSH IN | dump PUSHED IN |
| [ ] | DUMP Button: PUSH OUT | dump PUSHED OUT |
| [ ] | ELEC EMER Button: PUSH IN | elec-emer PUSHED IN |
| [ ] | ELT: ON | elt ON |
| [ ] | ENG 1 & 2 Switches: OFF | ice-eng-1 OFF, ice-eng-2 OFF |
| [ ] | ENG IGNITION Switch: AUTO | ignition-# AUTO |
| [ ] | ENG IGNITION Switch: OFF | ignition-# OFF |
| [ ] | Emergency/Parking Brake: APPLY | parking-brake SET |
| [ ] | Emergency/Parking Brake: ON | parking-brake SET |
| [ ] | Emergency/Parking Brake: RELEASE | parking-brake RELEASED |
| [ ] | FUEL XFR Button: AS REQUIRED | fuel-xfr (conforme o voo) |
| [ ] | FUEL XFR Button: PUSH IN | fuel-xfr PUSHED IN |
| [ ] | FUEL XFR Button: PUSH OUT | fuel-xfr PUSHED OUT |
| [ ] | FUEL XFR Button: PUSHED OUT | fuel-xfr PUSHED OUT |
| [ ] | Flap Lever: CYCLE | flap (conforme o voo) |
| [ ] | Flap: 1 | flap 1 |
| [ ] | Flap: 3 | flap 3 |
| [ ] | Flap: FULL | flap FULL |
| [ ] | Flap: MAXIMUM AVAILABLE | flap (conforme o voo) |
| [ ] | GEN 1 Switch: AUTO | gen-1 AUTO |
| [ ] | GEN 1 Switch: OFF | gen-1 OFF |
| [ ] | GEN 2 Switch: AUTO | gen-2 AUTO |
| [ ] | GEN 2 Switch: OFF | gen-2 OFF |
| [ ] | Generators 1 and 2: OFF, THEN AUTO | gen-1 OFF, gen-2 OFF, gen-1 AUTO, gen-2 AUTO |
| [ ] | HYD PUMP Knob: AUTO | hyd-pump AUTO |
| [ ] | HYD PUMP Knob: CHECK IN AUTO | hyd-pump AUTO |
| [ ] | HYD PUMP Knob: OFF | hyd-pump OFF |
| [ ] | HYD PUMP Knob: ON | hyd-pump ON |
| [ ] | LDG GEAR Lever: AS REQUIRED | ldg-gear (conforme o voo) |
| [ ] | LDG GEAR Lever: CYCLE | ldg-gear (conforme o voo) |
| [ ] | LDG GEAR Lever: DN | ldg-gear DN |
| [ ] | LDG GEAR Lever: MAINTAIN CONFIGURATION | ldg-gear (conforme o voo) |
| [ ] | LDG GEAR Lever: UP | ldg-gear UP |
| [ ] | Oxygen Bottle Valve Handle: PRESS TO RESTORE | oxygen-bottle PUSHED |
| [ ] | Oxygen Bottle Valve Handle: PULL TO CUTOUT | oxygen-bottle PULLED |
| [ ] | Oxygen Knob: CREW ONLY | supply-control CREW ONLY |
| [ ] | Oxygen Mask: DON, NORM | mask-regulator NORM |
| [ ] | Oxygen Masks: DON, 100% | mask-regulator 100% |
| [ ] | Oxygen Masks: DON, EMER THEN 100% | mask-regulator EMER, mask-regulator 100% |
| [ ] | Oxygen Masks: DON, EMER | mask-regulator EMER |
| [ ] | Oxygen SUPPLY CONTROL Knob: AS REQUIRED | supply-control (conforme o voo) |
| [ ] | Oxygen SUPPLY CONTROL Knob: PAX OVRD | supply-control PAX OVRD |
| [ ] | PITCH BKP MODE Switch: BKP | pitch-mode BKP |
| [ ] | PITCH BKP MODE Switch: OFF | pitch-mode OFF |
| [ ] | PRESN MODE Switch: MAN, THEN AUTO | press-mode MAN, press-mode AUTO |
| [ ] | PRESN MODE Switch: MAN | press-mode MAN |
| [ ] | PUSHER CUTOUT Button: PUSH IN | pusher-cutout PUSHED IN |
| [ ] | PUSHER CUTOUT Button: PUSH OUT | pusher-cutout PUSHED OUT |
| [ ] | Roll Trim: AS REQUIRED | roll-trim (conforme o voo) |
| [ ] | SHUTOFF 1 & 2 Buttons: PUSH IN | shutoff-1 PUSHED IN, shutoff-2 PUSHED IN |
| [ ] | SHUTOFF Button: PUSH IN | shutoff-# PUSHED IN |
| [ ] | SIGNS/OUTLET Switch (below 10000 ft): PED-BELTS/OFF | signs-outlet PED-BELTS/OFF |
| [ ] | SIGNS/OUTLET Switch: PED-BELTS/OFF | signs-outlet PED-BELTS/OFF |
| [ ] | SIGNS/OUTLET: PED-BELTS/OFF | signs-outlet PED-BELTS/OFF |
| [ ] | START/STOP Knob: START, THEN RUN | start-stop-# START |
| [ ] | START/STOP Knob: STOP | start-stop-# STOP |
| [ ] | START/STOP Knobs: START, THEN RUN | start-stop-1 START, start-stop-2 START |
| [ ] | START/STOP Knobs: STOP | start-stop-1 STOP, start-stop-2 STOP |
| [ ] | TO/GA Button: PRESS | toga PUSHED IN |
| [ ] | Thrust Lever 1: IDLE | thrust-1 IDLE |
| [ ] | Thrust Lever 2: IDLE | thrust-2 IDLE |
| [ ] | Thrust Lever: IDLE | thrust-# IDLE |
| [ ] | Thrust Levers: ADJUST | thrust-1 (conforme o voo), thrust-2 (conforme o voo) |
| [ ] | Thrust Levers: AS REQUIRED | thrust-1 (conforme o voo), thrust-2 (conforme o voo) |
| [ ] | Thrust Levers: IDLE | thrust-1 IDLE, thrust-2 IDLE |
| [ ] | Thrust Levers: REDUCE TO LONG RANGE | thrust-1 (conforme o voo), thrust-2 (conforme o voo) |
| [ ] | Thrust Levers: SAME N1 SET ON BOTH ENGINES | thrust-1 (conforme o voo), thrust-2 (conforme o voo) |
| [ ] | Thrust Levers: TO/GA | thrust-1 TO/GA, thrust-2 TO/GA |
| [ ] | WINGSTAB Switch: OFF, THEN ON | wingstab OFF, wingstab ON |
| [ ] | WINGSTAB Switch: OFF | wingstab OFF |
| [ ] | WSHLD 2 Switch: OFF | wshld-2 OFF |
| [ ] | Yaw Trim: AS REQUIRED | yaw-trim (conforme o voo) |
