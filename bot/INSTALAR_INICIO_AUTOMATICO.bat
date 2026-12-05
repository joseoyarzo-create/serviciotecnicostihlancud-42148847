@echo off
chcp 65001 >nul
title Instalador WhatsApp Taller
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalar.ps1"
if errorlevel 1 (
  echo.
  echo No se completo la instalacion. Revise el mensaje anterior.
  pause
)
