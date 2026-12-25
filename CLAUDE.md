# Simulador de checklist do Phenom 100 (G1000 Prodigy)

Aplicação web de uso pessoal. O usuário lê o item no MFD, acha a chave na cabine, aciona e marca com ENT.
Objetivo: memória muscular. O treino mede localização do controle e motivo do item.
Leia `docs/PLANO.md` antes de começar qualquer fase.

## Aeronave e painel

- Phenom 100 com Garmin G1000 Prodigy original. Não é NXi nem G3000.
- Sem speed brake: remover a chave e os itens correspondentes.
- Um piloto, assento da esquerda. Nos checklists, não mostrar a coluna "answered by" do SOP.
  Nos procedimentos e emergências, o usuário executa tudo e as chamadas de PF e PM aparecem em texto.
- Com detector de gelo. Painel TEST com knob (FIRE, ANN, OFF, STALL PROT, ICE DET) e botão START, como no POH 6-14-05, p. 4.
  Usar sempre as linhas "PHENOM 100 WITH ICE DETECTOR". O pôster mostra a versão antiga, de três botões: ignorar.
  Posição provisória: alto do console esquerdo, a conferir pelo piloto no simulador ao fim da fase 3. Deve ser trocável só pelo JSON do painel.

## Conteúdo: regras inegociáveis

1. Nunca inventar, completar, corrigir ou traduzir texto de checklist. Se faltar no manual, parar e perguntar.
2. Toda linha tem documento, revisão e página, e nasce com `"conferido": false`. Só o usuário muda para `true`.
3. A referência é sempre o Phenom 100 com G1000. Prioridade das fontes: AFM, POH, QRH e, por último, SOP, na revisão mais nova da pasta.
   A prioridade só vale para página que se aplica a esse avião. Se a página for só do G3000 (100EV/EX), usar o SOP.
   Conferir a aplicabilidade página a página: no AFM, pela lista de páginas efetivas, que marca as do G3000.
   No SOP-4590 rev. 7, usar os blocos do Phenom 100 e "AIRPLANES WITH G1000 AVIONICS ONLY".
   Descartar linhas "PHENOM 300 ONLY" e "G3000 AVIONICS ONLY".
   Gelo e turbulência vêm do QRH-2658 rev. 12, não do texto explicativo do SOP.
4. O POH da pasta é só do 100EV/EX, e o QRH rev. 29 só cita o G3000: não usar nenhum dos dois como texto do G1000.
   Exceção: a explicação dos sistemas, que não é texto de checklist (ver Arquitetura).
   O QRH do G1000 é o QRH-2658 rev. 12 (18/11/2014), enviado pelo usuário. Dele vêm gelo, Smoke, Non-Annunciated e
   Annunciated, em `conteudo/qrh/`, e o índice CAS, em `conteudo/cas/`. No MFD, cada bloco do QRH é um grupo de EMERGCY.
   As setas de Yes/No são desenho: conferir o destino na imagem da página, nunca deduzir do texto.
   Itens de memória: os Φ do SOP nas cinco emergências da fase 7; nas demais, os da caixa do QRH.
   Procedimentos por fase de voo: só os do SOP listados em `docs/PLANO.md`, linhas do Phenom 100, com as chamadas literais.
   Mensagem CAS só aparece se o SOP a descrever naquele ponto.
5. Motivo do item precisa citar o trecho de manual que o sustenta. Sem trecho, `"motivo": null`.
6. Divergência entre manuais: registrar em `docs/DIVERGENCIAS.md` e perguntar.
7. Os PDFs e o pôster são só para consulta local. Nunca versionar, embutir ou copiar imagens deles.

## Fidelidade

- O checklist não se marca sozinho. Acionar a chave e marcar o item são duas ações.
- Marcar sem a chave na posição certa é permitido e não gera aviso na hora. O erro aparece na revisão da etapa.
- Escolher um checklist, procedimento ou emergência já abre a página dele no MFD.
- Destaque da próxima ação (painel, chave ou tecla da moldura): opcional, na barra de configurações. Vale em
  Demonstração, Ler e fazer e consulta livre. Nunca no Scan flow nem na Prova, que são de memória.
- Decisões Sim/Não do manual são texto corrido. O treino segue o caminho com mais itens.
- Cada painel fica sempre no mesmo lugar da tela, inclusive quando ampliado.
- Clicar na chave a move. Clicar no nome da chave registra "conferi", sem mover.
- Aviso fixo e discreto: "somente para estudo, não usar em voo".

## Scan flow

- Cobra a ordem exata dos itens cadastrados, na fonte definida pela regra 3. No SOP, vale a lista NORMAL CHECKLIST
  (3-00, p. 5 a 18), não o detalhamento (p. 19 em diante).
- Dentro de um mesmo item, vale qualquer ordem, salvo quando ele repete um controle ou usa mola (TEST e depois START).
- Ação fora de ordem não é bloqueada nem avisada na hora. A revisão mostra a sequência feita ao lado da correta.
- Chaves em par (1 & 2) valem em qualquer ordem entre si.
- Chave já na posição certa conta quando o usuário clica no nome dela.
- A cada treino, sortear algumas chaves fora de posição.
- Itens fora da cabine (porta, documentos, pinos) não entram na ordem.

## Arquitetura

- React, TypeScript (strict) e Vite. Sem servidor.
- `src/motor/`: TypeScript puro. Recebe estado e comando, devolve novo estado. Não importa nada de interface.
- `src/mfd/`: moldura, 12 teclas, knob FMS duplo, ENT, CLR e tela.
- `src/cabine/`: painéis em SVG e seis tipos de controle (chave, knob seletor, botão, botão com proteção, alavanca, punho).
- `src/treino/`: modos Demonstração, Ler e fazer, Scan flow e Motivo; medição e revisão.
  A Demonstração envia ao motor os mesmos comandos que o usuário enviaria. Não criar animação paralela.
- `conteudo/`: um JSON por checklist e por procedimento do SOP. `cabine/`: um JSON por painel. Ambos validados com Zod.
- Painéis são desenhados planos e não sabem de câmera. A visão em primeira pessoa, se adotada, só os posiciona em volta do piloto.
- Não simular voo nem resposta do piloto automático. O momento do voo é uma faixa de texto.
- `src/sistemas/`: esquemas elétrico, pneumático, de combustível, de gelo e hidráulico, calculados só da posição
  das chaves, sem física nem falhas. Texto em `conteudo/sistemas/`, com página e bloco do POH. Bloco ALL vale para
  o avião; bloco G3000 aparece como "a conferir". O que o manual não descreve não se deduz.
- `src/telas/`: PFD e inicialização do G1000, desenhados. Não copiar imagem nem logotipo dos manuais.
- Item que aponta para controle ou posição inexistente deve quebrar o build.
- Não publicar no GitHub Pages: o site fica público mesmo com repositório privado.

## Forma de trabalho

- Uma fase por vez. Não adiantar a próxima.
- Regra nova ou alterada começa pelo teste (Vitest). Tela é verificada com Playwright.
- Interface em português; textos do avião em inglês, como no manual.
- Simplicidade e usabilidade antes de recurso extra. Não criar tela, opção ou dependência que a fase não peça.
- Ao terminar uma etapa: rodar os testes, mostrar como abrir e o que testar, e pedir confirmação antes do commit.
