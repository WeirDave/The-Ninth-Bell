#!/bin/bash
# Opens the 3D version in its own full-screen window on Linux. Windows uses "Play The Ninth Bell 3D.bat".
# Saved games live in ~/.local/share/TheNinthBell.
game="$(cd "$(dirname "$0")" && pwd)/The Ninth Bell 3D.html"

if [ ! -f "$game" ]; then
  echo "The game was not found: $game"
  echo "Unpack the whole ZIP and start the game from the unpacked folder."
  exit 1
fi

# In a file address these characters would end the path or be read as a code.
address=${game//\%/%25}
address=${address//\#/%23}
address=${address//\?/%3F}
address=${address// /%20}

for browser in google-chrome google-chrome-stable microsoft-edge microsoft-edge-stable brave-browser chromium chromium-browser; do
  command -v "$browser" >/dev/null 2>&1 || continue
  saves="${XDG_DATA_HOME:-$HOME/.local/share}/TheNinthBell"
  # Chromium installed as a snap, as on Ubuntu, may not write to hidden folders.
  case "$browser" in chromium*) [ -e /snap/bin/chromium ] && saves="$HOME/snap/chromium/common/TheNinthBell" ;; esac
  # nohup, because closing the terminal would close the game with it.
  nohup "$browser" --app="file://$address" --start-fullscreen \
    --user-data-dir="$saves" \
    --no-first-run --no-default-browser-check --disable-sync --allow-browser-signin=false \
    --disable-features=msImplicitSignin --disable-extensions >/dev/null 2>&1 &
  # A browser that cannot start is gone within seconds. One that was open already passes the game on and ends without an error.
  for _ in 1 2 3 4 5 6 7 8 9 10; do sleep 0.5; kill -0 $! 2>/dev/null || break; done
  kill -0 $! 2>/dev/null || wait $! || continue
  echo "The game is open in its own window. If none appears, open \"The Ninth Bell 3D.html\" in a browser."
  exit 0
done

# Firefox cannot open a page in a window of its own.
xdg-open "$game" && echo "The game is open in the browser, which also keeps its saved games."
