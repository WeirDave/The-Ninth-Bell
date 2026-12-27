@echo off
rem Brings this copy of the game up to the latest release. The work is done by the .ps1 file beside it, which opens in Notepad when it is double-clicked.
rem The last line holds everything that is left to do: cmd reads this file as it runs, and by then the file has been replaced.
setlocal
title The Ninth Bell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0updater.ps1" & echo. & pause & exit
