@echo off
rem Opens the 3D version in its own full-screen window. Saved games live in %LOCALAPPDATA%\TheNinthBell.
setlocal DisableDelayedExpansion
set "GAME=%~dp0The Ninth Bell 3D.html"
setlocal EnableDelayedExpansion
if not exist "!GAME!" (
  echo "The Ninth Bell 3D.html" is not in the same folder as this file.
  echo.
  echo Unpack the whole ZIP first: right-click it, choose "Extract All", and start the game from the new folder.
  echo.
  pause
  exit /b 1
)
rem In an address, these characters mean something else.
set "PAGE=!GAME:%%=%%25!"
set "PAGE=!PAGE:#=%%23!"
set "PAGE=!PAGE: =%%20!"
set "PAGE=!PAGE:\=/!"
set "EDGE=!ProgramFiles(x86)!\Microsoft\Edge\Application\msedge.exe"
if not exist "!EDGE!" set "EDGE=!ProgramFiles!\Microsoft\Edge\Application\msedge.exe"
if not exist "!EDGE!" set "EDGE=!ProgramFiles!\Google\Chrome\Application\chrome.exe"
if exist "!EDGE!" (
  start "" "!EDGE!" --app="file:///!PAGE!" --start-fullscreen --user-data-dir="!LOCALAPPDATA!\TheNinthBell" --no-first-run --no-default-browser-check --disable-sync --allow-browser-signin=false --disable-features=msImplicitSignin --disable-extensions
) else (
  start "" "!GAME!"
)
