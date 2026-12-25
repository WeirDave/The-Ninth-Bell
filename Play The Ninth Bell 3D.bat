@echo off
rem Opens the 3D version in its own full-screen window. Saved games live in %LOCALAPPDATA%\TheNinthBell.
setlocal
set "GAME=%~dp0The Ninth Bell 3D.html"
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if exist "%EDGE%" (
  start "" "%EDGE%" --app="file:///%GAME:\=/%" --start-fullscreen --user-data-dir="%LOCALAPPDATA%\TheNinthBell" --no-first-run --no-default-browser-check --disable-sync --allow-browser-signin=false --disable-features=msImplicitSignin --disable-extensions
) else (
  start "" "%GAME%"
)
