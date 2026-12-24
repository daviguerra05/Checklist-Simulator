# Prompts por fase

Abra o Claude Code nesta pasta e cole um prompt por vez. Só avance quando a condição da fase for cumprida.

## Fase 0: base

Leia CLAUDE.md e docs/PLANO.md. Execute só a fase 0.
Crie o projeto com Vite, React e TypeScript strict, com Vitest, Playwright e Zod, na estrutura de pastas do CLAUDE.md.
Inicie o Git e confirme com `git status` que nenhum PDF nem o pôster será versionado.
Mostre um teste passando em cada ferramenta. Não crie tela além de uma página vazia com o aviso de estudo.
Antes do primeiro commit, liste os arquivos que entrarão nele e espere minha confirmação.

## Fase 1: motor

Leia docs/PLANO.md. Execute só a fase 1, em src/motor/, sem interface.
Antes de escrever código, proponha em poucas linhas os tipos de estado e de comando e espere meu ok.
Depois escreva primeiro os testes: um grupo por regra (1 a 8), mais EXIT CHECKLISTS? e a volta ao último item.
Use checklists fictícios curtos nos testes, marcados como fictícios.
Inclua o estado das chaves como parte do motor, independente da marcação do checklist.

## Fase 2: MFD

Leia docs/PLANO.md. Execute só a fase 2.
Cadastre BEFORE START em conteudo/, a partir do SOP-4590 rev. 7 (3-00, p. 9 e 10), só linhas do Phenom 100.
Use as linhas "PHENOM 100 WITH ICE DETECTOR ONLY" e descarte as "WITHOUT ICE DETECTOR".
Mostre-me a tabela extraída ao lado da página do PDF para eu conferir antes de construir a tela.
Depois construa a moldura em SVG original, com 12 teclas, knob FMS duplo, ENT e CLR, e a tela em HTML.
Teste com Playwright o checklist inteiro usando só os controles do MFD.

## Fase 3: cabine

Siga as posições provisórias de docs/DIVERGENCIAS.md.
Leia docs/PLANO.md. Execute só a fase 3.
Primeiro crie os JSON de cabine/ com posição, tipo e posições de cada controle, usando o pôster só como referência. Mostre a lista e espere meu ok.
Depois construa os seis tipos de controle animados em uma página de teste, para eu experimentar cada movimento.
Só então monte a cabine, com ampliação por clique e o MFD sempre legível, e cadastre COCKPIT SAFETY INSPECTION.
Depois faça o teste da primeira pessoa descrito no plano, só com o painel ELECTRICAL e um botão para alternar as visões. Prefira CSS 3D; só proponha outra biblioteca se ele não atender, e espere meu ok.
Não leve a primeira pessoa aos demais painéis antes da minha decisão.
Ao final, gere uma lista curta dos painéis e controles para o piloto conferir as posições na tela.

## Fase 4: etapas normais

Leia docs/PLANO.md. Execute só a fase 4.
Cadastre as etapas que faltam do SOP-4590 (3-00, p. 5 a 18), uma por vez. A cada uma, mostre a tabela extraída com a página e espere meu ok.
Ligue cada item à sua ação: controle e posição, página do MFD a consultar, ou item sem ação na cabine.
Crie as páginas STATUS, FUEL e ELEC como telas estáticas com valores normais, só com o que os itens pedem para ler.
Ao final, gere uma lista de conferência para o piloto, com item, resposta, página e um campo de visto.

## Fase 5: treino

Leia a seção "Scan flow" do CLAUDE.md. Execute só a fase 5.
Comece pela Demonstração: ela envia ao motor os mesmos comandos do usuário, um item por vez, com pausar, avançar e voltar. A chave se ilumina antes de se mover.
Depois escreva os testes da ordem exata: par em qualquer ordem, item fora de ordem, item esquecido, chave conferida pelo nome e chave sorteada fora de posição.
Em seguida faça a revisão da etapa: sequência feita ao lado da correta, tempo por item e motivo com a fonte.
Para os motivos, proponha um rascunho por item citando o trecho do manual. Sem trecho, deixe vazio e me liste no final.
After Takeoff e Before Landing abrem direto em scan flow.

## Fase 6: procedimentos do SOP

Leia docs/PLANO.md. Execute só a fase 6, um procedimento por vez, começando pela aproximação visual.
Extraia do SOP os momentos do voo, as ações, as velocidades e as chamadas, só linhas do Phenom 100 com G1000 e sem speed brake. Mostre a tabela com as páginas e espere meu ok.
Mostre o momento em uma faixa de texto e as chamadas com a indicação PF ou PM. O usuário executa todas as ações.
Acrescente à cabine o painel AFCS com os controles que os procedimentos usam, sem simular a resposta do avião.
Os quatro modos de treino devem funcionar aqui sem código duplicado.

## Fase 7: emergências do SOP

Leia docs/PLANO.md. Execute só a fase 7.
Cadastre os itens marcados com Φ dos cinco procedimentos listados no plano, só linhas do Phenom 100 e sem speed brake. Mostre a extração e espere meu ok.
Não crie página de checklist no MFD para eles: o texto do checklist eletrônico do G1000 não está disponível.
O usuário recebe a situação e executa os itens na cabine, em ordem. A revisão funciona como no scan flow.
