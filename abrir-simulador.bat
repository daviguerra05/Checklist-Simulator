@echo off
chcp 65001 >nul
title Simulador do Phenom 100
set "ESTE=%~f0"
cd /d "%~dp0"
if "%~1"=="atualizado" goto preparar

rem Já está aberto? Só mostra no navegador.
curl -s --max-time 2 http://localhost:5173/ 2>nul | findstr /c:"Simulador de checklist do Phenom 100" >nul
if not errorlevel 1 (
  echo O simulador já está aberto em http://localhost:5173
  if /i not "%BROWSER%"=="none" start "" http://localhost:5173
  exit /b 0
)

rem Busca a versão nova no GitHub. Se não der, segue com a que já está na pasta.
if not exist .git goto preparar
where git >nul 2>nul
if errorlevel 1 (
  echo O Git não está instalado: abrindo a versão atual, sem buscar atualizações.
  goto preparar
)
echo Buscando atualizações...
set GIT_TERMINAL_PROMPT=0
set GCM_INTERACTIVE=never
git -c http.lowSpeedLimit=1000 -c http.lowSpeedTime=10 fetch --quiet >nul 2>nul
if errorlevel 1 (
  echo Não consegui buscar atualizações. Confira a internet.
  echo Abrindo a versão atual.
  goto preparar
)
git merge-base --is-ancestor "@{u}" HEAD >nul 2>nul
if not errorlevel 1 (
  echo O simulador já está na versão mais nova.
  goto preparar
)
rem Só avança se nada do que foi mudado na pasta for perdido. A atualização pode trocar este arquivo,
rem por isso ele se reabre no mesmo bloco, que o Windows já leu inteiro.
git -c merge.autostash=false merge --ff-only --quiet "@{u}" >nul 2>nul && (
  echo Simulador atualizado.
  call "%ESTE%" atualizado
  exit /b
)
echo Há uma versão nova, mas ela conflita com mudanças feitas nesta pasta.
echo Nada foi alterado. Abrindo a versão atual.

:preparar
where node >nul 2>nul
if errorlevel 1 (
  echo O Node.js não está instalado.
  echo Baixe a versão LTS em https://nodejs.org, instale e abra este arquivo de novo.
  pause
  exit /b 1
)

rem Versões aceitas pelo Vite: 20.19 ou mais nova da linha 20, e 22.12 em diante.
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=12)||(a===20&&b>=19)?0:1)"
if errorlevel 1 (
  echo O Node.js deste computador é antigo.
  echo Baixe a versão LTS em https://nodejs.org, instale e abra este arquivo de novo.
  pause
  exit /b 1
)

rem Instala na primeira vez e quando uma atualização do projeto muda as dependências.
fc /b package-lock.json node_modules\.instalado >nul 2>nul
if errorlevel 1 (
  echo Instalando o que falta. Precisa de internet e pode levar alguns minutos.
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo A instalação falhou. Confira a internet e tente de novo.
    pause
    exit /b 1
  )
  copy /y package-lock.json node_modules\.instalado >nul
)

echo.
echo Abrindo o simulador. Deixe esta janela aberta enquanto usa.
echo Para fechar, aperte Ctrl + C aqui ou feche a janela.
echo No tablet, use o endereço que aparece em Network.
echo.
call npm run dev -- --open
if errorlevel 1 pause
