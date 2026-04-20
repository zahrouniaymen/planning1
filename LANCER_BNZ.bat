@echo off
title BNZ Planning System
color 0A
echo.
echo  ============================================
echo      BNZ PLANNING SYSTEM - Demarrage
echo  ============================================
echo.
echo  Lancement du serveur...
echo  L'application va s'ouvrir dans votre navigateur.
echo.
cd /d "%~dp0"
start http://localhost:5173
npm run dev
pause
