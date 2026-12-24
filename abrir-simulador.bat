@echo off
chcp 65001 >nul
title Simulador do Phenom 100
cd /d "%~dp0"

rem Já está aberto? Só mostra no navegador.
curl -s --max-time 2 http://localhost:5173/ 2>nul | findstr /c:"Simulador de checklist do Phenom 100" >nul
if not errorlevel 1 (
  echo O simulador já está aberto em http://localhost:5173
  if /i not "%BROWSER%"=="none" start "" http://localhost:5173
  exit /b 0
)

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
