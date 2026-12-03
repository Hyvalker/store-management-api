@echo off
title Bamba Aqua - Backup Local
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\backup.ps1" -OpenFolder
echo.
pause
