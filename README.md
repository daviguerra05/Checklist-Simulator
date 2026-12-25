# Simulador de checklist do Phenom 100 (G1000 Prodigy)

Treino pessoal de checklists: você lê o item no MFD, acha a chave na cabine, aciona e marca com ENT.

**Somente para estudo, não usar em voo.**

## Jeito mais fácil

No Windows, com o Node.js instalado, dê dois cliques em `abrir-simulador.bat`, na pasta do projeto.
Ele busca a versão nova no GitHub, instala o que faltar, inicia o simulador e abre o navegador.
Para fechar, feche a janela preta.

Sem internet, ou se a versão nova conflitar com algo que você mudou na pasta, ele avisa e abre a versão atual.
Para buscar atualizações, a pasta precisa ter sido baixada com `git clone`, como abaixo, e não em ZIP.

Se o Windows mostrar um aviso de segurança, confira se o arquivo veio deste projeto antes de permitir.

O passo a passo abaixo faz o mesmo, comando por comando.

## Antes de começar

Você precisa de:

- **Node.js** 22.12 ou mais novo: <https://nodejs.org> (versão LTS).
- **Git**: <https://git-scm.com>.
- Edge ou Chrome atualizado.

Para conferir se o Node está instalado, abra o PowerShell e digite:

```powershell
node -v
```

## Instalar (só na primeira vez)

1. Baixe o projeto:

   ```powershell
   git clone https://github.com/daviguerra05/Checklist-Simulator.git
   ```

2. Entre na pasta:

   ```powershell
   cd Checklist-Simulator
   ```

3. Instale as dependências:

   ```powershell
   npm install
   ```

## Abrir o simulador

1. Na pasta do projeto, rode:

   ```powershell
   npm run dev
   ```

2. Abra <http://localhost:5173> no navegador, com a janela maximizada.
3. Para fechar, volte ao PowerShell e aperte `Ctrl + C`.

Depois de instalado, funciona sem internet.

## Usar no tablet

O simulador já abre em `0.0.0.0`, ou seja, aceita outros aparelhos da mesma rede Wi-Fi.

1. No computador, abra o simulador, pelo `.bat` ou com `npm run dev`.
2. No tablet, abra o endereço que aparece em `Network`, por exemplo `http://192.168.0.10:5173`.
   Se houver mais de um, use o que tem `Wi-Fi` ao lado.

Se o Windows perguntar sobre o firewall, permita só em redes privadas. Evite usar em Wi-Fi público: qualquer
pessoa na rede consegue abrir o simulador, que traz texto dos manuais. Os PDFs e o pôster ficam bloqueados.

## Como treinar

1. Abaixo do MFD, escolha a etapa, o procedimento ou a emergência.
2. Escolha o modo:

   | Modo | O que você faz |
   | --- | --- |
   | Demonstração | Observa a cabine executar a etapa |
   | Ler e fazer | Lê no MFD, aciona a chave e marca com ENT |
   | Scan flow | Faz tudo de memória, na ordem, e depois confere |
   | Motivo | Responde por que cada item existe |

3. Clique em **Começar** e, no fim, em **Terminar** para ver a revisão.

Ao escolher um checklist, a página dele já abre no MFD.

**Prova** sorteia três situações e só mostra o resultado no fim.
**Mensagem CAS** procura a mensagem no índice do QRH e abre o procedimento no MFD.

### Barra de configurações

Fica embaixo da tela, e as escolhas ficam guardadas no navegador.

| Controle | O que faz |
| --- | --- |
| Cockpit Flow | Mostra o painel e a chave da próxima ação. No Scan flow e na Prova não aparece: são de memória |
| Synoptic | Ao mover uma chave, abre uma janela com o que mudou no sistema |
| Intervalo da Demonstração | Espera de 0 a 15 segundos entre um item e o próximo |

Ao ligar as baterias ou a GPU, as telas passam pela inicialização. `ENT` adianta.

### Comandos

| Onde | No computador | No tablet |
| --- | --- | --- |
| Ampliar um painel | Clique nele; `Esc` volta | Toque nele; toque fora para voltar |
| Chave e knob | Botão esquerdo volta uma posição, direito avança | Toque no lado para onde quer mover |
| Alavanca | Arraste | Arraste |
| Botão com proteção | Clique na capa, depois no botão | Toque na capa, depois no botão |
| Conferir sem mover | Clique no nome da chave | Toque no nome da chave |
| FMS pequeno | Roda do mouse ou setas para cima e para baixo | Toque no lado do knob |
| FMS grande | `Shift` + roda ou setas para os lados | Toque no lado do knob |
| ENT e CLR | `Enter` e `Backspace` | Toque na tecla |

O histórico dos treinos fica só no navegador em que você treinou.

## Se algo der errado

| Problema | O que fazer |
| --- | --- |
| `npm` não é reconhecido | Instale o Node.js e abra o PowerShell de novo |
| `Port 5173 is in use` | O Vite usa outra porta: abra o endereço que ele mostrar |
| `Found another Vite dev process` | O simulador já está aberto em outra janela. Use aquela ou feche-a |
| Erro depois de atualizar o projeto | Rode `npm install` de novo |

## Atualizar

O `abrir-simulador.bat` já faz isso ao abrir. Para fazer à mão:

```powershell
git pull
```

```powershell
npm install
```

## Para quem mexe no código

| Comando | O que faz |
| --- | --- |
| `npm test` | Testes das regras e do conteúdo |
| `npm run test:tela` | Testes de tela, no Edge |
| `npm run build` | Confere os tipos, roda os testes e gera `dist/` |

- Regras do projeto: [CLAUDE.md](CLAUDE.md). Plano: [docs/PLANO.md](docs/PLANO.md).
- Conteúdo a conferir com o piloto: arquivos `docs/CONFERENCIA-*.md`.
- Os manuais ficam só no computador, em pastas que o Git ignora. Nunca versionar, nem publicar o site: ele traz texto de manual confidencial.
