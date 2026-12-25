# Plano resumido

Versão completa, com desenhos: https://claude.ai/artifact/W4MKvxwRdGNczayRWSWE3W

## Regras da página de checklist (guia Garmin 190-00728-04, p. 604 a 606)

1. Knob FMS grande troca o campo (GROUP ou CHECKLIST). O pequeno percorre as opções; ENT confirma.
2. ENT ou CHECK marca o item, que fica verde com um visto, e o cursor desce para o próximo.
3. Se o item já está marcado, CHECK passa a se chamar UNCHECK. CLR também desmarca.
4. Qualquer um dos knobs FMS percorre os itens sem marcar.
5. Com tudo marcado, aparece "*Checklist Finished*" em verde.
6. Chegar a GO TO NEXT CHECKLIST? com itens pendentes mostra "*CHECKLIST NOT FINISHED*" em amarelo.
7. RETURN volta da emergência para o checklist anterior e fica apagado fora dela.
8. Sem cartão SD válido, a tecla CHKLIST não fica disponível.

Também: no último checklist do grupo aparece EXIT CHECKLISTS?, e ENT sai da página.
EXIT sai a qualquer momento; ao voltar, o cursor está no último item selecionado.

Cores: pendente azul-claro; selecionado branco em caixa branca; marcado verde; nota cinza; caution amarelo; warning vermelho.

Teclas (de 1 a 12). Página comum do MFD: 1 SYSTEM, 3 MAP, 10 DCLTR, 11 SHW CHRT, 12 CHKLIST.
Página de checklist: 1 SYSTEM, 6 CHECK, 7 RETURN, 11 EXIT, 12 EMERGCY.

## Controles da cabine

| Tipo | Exemplos | Movimento |
| --- | --- | --- |
| Chave de 2 ou 3 posições | BATT, GEN, FUEL PUMP, WSHLD, SIGNS/OUTLET | Haste inclina |
| Knob seletor | BUS TIE, BLEED, HYD PUMP, START/STOP, TEST | Gira entre as marcas |
| Botão | GPU, XFR, PUSHER CUTOUT, T/O CONFIG | Entra e sai; barra branca fora da posição normal |
| Botão com proteção | ELEC EMER, DUMP, SHUTOFF 1 e 2 | Capa abre, depois o botão entra |
| Alavanca | FLAP, thrust levers, LDG GEAR | Desliza entre as posições |
| Punho | Válvula de oxigênio, parking brake | Puxa ou empurra |

Interação no computador: botão esquerdo do mouse volta uma posição (gira para a esquerda), direito avança (gira para a direita), alavanca é arrastada.
Clique no nome da chave registra "conferi" sem mover.
FMS: roda do mouse gira o pequeno, Shift com a roda gira o grande. Teclado: setas, Enter (ENT), Backspace (CLR).

## Exemplo de item

```json
{
  "tipo": "item",
  "desafio": "SIGNS/OUTLET Switch",
  "resposta": "BELTS/ON",
  "acao": { "controle": "signs-outlet", "posicao": "BELTS/ON" },
  "motivo": null,
  "memoria": false,
  "fonte": { "doc": "SOP-4590", "rev": 7, "pagina": "3-00, p. 9" },
  "conferido": false
}
```

Outros tipos de linha: nota, caution, warning, condicao, decisao, espera, divisoria, remissao, tabela.
Só "item" recebe marcação.

## Fases

| Fase | O que é construído | Pronta quando |
| --- | --- | --- |
| 0. Base | Repositório privado, projeto vazio e testes rodando | Os PDFs não aparecem no Git |
| 1. Motor | Regras do checklist e estado das chaves, sem tela | As 8 regras passam nos testes |
| 2. MFD | Painel interativo com BEFORE START | O checklist inteiro é feito só com os controles do MFD |
| 3. Cabine | Painéis na posição real, seis controles animados e teste da primeira pessoa | COCKPIT SAFETY INSPECTION feita acionando cada chave, e visão decidida |
| 4. Normal | As 12 etapas do SOP (3-00, p. 5 a 18); páginas STATUS, FUEL e ELEC estáticas | O piloto conferiu cada linha |
| 5. Treino | Demonstração, scan flow em ordem exata, Motivo, medição e revisão | Erros de ordem e tempo por item aparecem e caem com a repetição |
| 6. Procedimentos do SOP | Decolagem, aproximação visual, pouso e arremetida | Aproximação visual completa, com as chamadas |
| 7. Emergências do SOP | Itens de memória (Φ) de cinco procedimentos da seção 5 | Os cinco executados na cabine sem consulta |
| 8. Prova e tablet | Situações sorteadas e toque | Um piloto usa no tablet sem explicação |
| 9. Gelo, Smoke e Non-Annunciated | Blocos do QRH-2658 rev. 12 no MFD, com EMERGCY e RETURN | Toda linha aparece girando o FMS |
| 10. Annunciated e busca por CAS | 14 sistemas do QRH e as 162 mensagens do índice | Cada mensagem abre o próprio procedimento |
| 11. Estudo guiado | Destaque da próxima ação, energização das telas, janelas dos sistemas e intervalo da Demonstração | Os barramentos seguem as figuras do POH 6-04-40 |

**Situação em 25/12/2026:** todas as fases construídas. Falta a conferência do conteúdo pelo usuário e pelo piloto, nos
arquivos `docs/CONFERENCIA-*.md`.

Primeira versão completa: fim da fase 5. As fases 0 a 8 usam só o material da pasta.

## Modos

| Modo | Como funciona | O que mede |
| --- | --- | --- |
| Demonstração | A cabine executa a etapa, com a chave iluminada e em movimento | Nada |
| Ler e fazer | Lê no MFD, acha a chave, aciona e marca com ENT | Acerto na primeira tentativa e tempo |
| Scan flow | Faz tudo de memória e depois confere no checklist | Esquecidos, posição errada e ordem |
| Motivo | Ao fim da etapa, responde por que o item existe | Acertos por item |

## Teste da primeira pessoa (fase 3)

Câmera no assento esquerdo, com quatro direções: painel principal, console esquerdo, pedestal e teto.
Testar só com o painel ELECTRICAL, nas duas visões. Adotar se os três critérios passarem:

1. Nomes das chaves legíveis sem ampliar.
2. Usuário acha a chave tão rápido quanto na visão plana.
3. Piloto reconhece a direção de cada painel.

Se um falhar, manter a visão plana. A perspectiva é aproximada: o pôster não traz ângulos nem distâncias.

**Decisão do usuário (24/12/2026): manter a visão plana.** O critério 1 falhou em 1366 x 768: nomes com 7 a 9 px
em primeira pessoa, contra 13 px na plana ampliada. Os critérios 2 e 3 não foram medidos.
A primeira pessoa não vai para os demais painéis. A página do teste foi apagada; está no histórico do Git (`71515ae`).

## Procedimentos da fase 6

| Procedimento | Fonte no SOP |
| --- | --- |
| Decolagem normal | 3-00, p. 53 a 55 |
| Aproximação visual | 4-00, p. 59 a 61 |
| Pouso normal | 3-00, p. 64, e 4-00, p. 67 |
| Arremetida | 3-00, p. 62 e 63 |

Uma faixa de texto informa o momento do voo e avança quando as ações daquele momento terminam.
O painel AFCS entra na cabine, sem simular a resposta do avião.

## Emergências da fase 7

Engine Fire on Ground (5-00, p. 3), Emergency Evacuation (p. 4 e 5), Rejected Takeoff (p. 6 a 8),
Engine Fire, Severe Damage or Separation (p. 24 e 25) e Emergency Descent (p. 31 e 32).

## A confirmar com o piloto (não impede o começo)

- Posição de cada painel, em especial o TEST: conferir no simulador ao fim da fase 3, antes de treinar.
- Ordem de HYD PUMP e ELT; tensão mínima de bateria. Ver docs/DIVERGENCIAS.md.
