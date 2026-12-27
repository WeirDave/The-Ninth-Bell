#!/bin/bash
# Opens the 3D version in its own full-screen window on macOS. Windows uses "Play The Ninth Bell 3D.bat".
# Saved games live in ~/Library/Application Support/TheNinthBell.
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

for browser in "Google Chrome" "Microsoft Edge" "Brave Browser" "Chromium"; do
  for folder in /Applications "$HOME/Applications"; do
    app="$folder/$browser.app"
    [ -d "$app" ] || continue
    # -n, because a browser that is already open would ignore the arguments.
    open -n -a "$app" --args --app="file://$address" --start-fullscreen \
      --user-data-dir="$HOME/Library/Application Support/TheNinthBell" \
      --no-first-run --no-default-browser-check --disable-sync --allow-browser-signin=false \
      --disable-features=msImplicitSignin --disable-extensions || continue
    echo "The game is open in its own window. This window can be closed."
    exit 0
  done
done

# Safari and Firefox cannot open a page in a window of its own.
open "$game" && echo "The game is open in the browser, which also keeps its saved games. This window can be closed."
