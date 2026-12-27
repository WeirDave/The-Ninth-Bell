#!/bin/bash
# Brings this copy of The Ninth Bell up to the latest release, on macOS and Linux. Windows uses "updater.ps1", which does the same.
# Start it with "Update The Ninth Bell.command" on macOS, or "Update The Ninth Bell.sh" on Linux.
#
# It asks GitHub for the latest release, downloads the ZIP, compares it with its published SHA-256, and only then
# replaces the files of the game. The files that were replaced are kept in the folder "Previous version".
# If something goes wrong on the way, they are put back.
#
# Saved games are kept by the browser and not in this folder, so nothing here touches them.
# Files in this folder that are not part of the game are left alone, which is why single files are replaced and not the whole folder.
#
# macOS comes with bash 3.2, so nothing newer may be used here.
latest="${1:-https://api.github.com/repos/WeirDave/The-Ninth-Bell/releases/latest}" # Another address is used by the tests.

here="$(cd "$(dirname "$0")" && pwd)"
game='The Ninth Bell.html'
needed=("$game" 'The Ninth Bell 3D.html' 'Play The Ninth Bell.command' 'Play The Ninth Bell.sh' 'Update The Ninth Bell.command' 'Update The Ninth Bell.sh' 'updater.sh')
kept="$here/Previous version"
temp=''
old=''
changing=''

say() { if [ -t 1 ]; then printf '\033[%sm%s\033[0m\n' "$1" "$2"; else printf '%s\n' "$2"; fi; }
has() { command -v "$1" >/dev/null 2>&1; }
clean() { [ -z "$temp" ] || rm -rf "$temp"; }
trap clean EXIT
trap 'fail "It was stopped."' HUP INT TERM

# Versions before the updater have no mark in the file. They count as 0.0.0, so that any release is newer.
version_of() {
  local v
  v="$(LC_ALL=C sed -n 's/.*<meta name="version" content="\([0-9]*\.[0-9]*\.[0-9]*\)">.*/\1/p' "$1/$game" 2>/dev/null | head -n 1)"
  echo "${v:-0.0.0}"
}

# Whether the first version is newer than the second.
newer() {
  local a b i
  IFS=. read -r -a a <<< "$1"
  IFS=. read -r -a b <<< "$2"
  for i in 0 1 2; do
    [ "$((10#${a[i]}))" -eq "$((10#${b[i]}))" ] || { [ "$((10#${a[i]}))" -gt "$((10#${b[i]}))" ]; return; }
  done
  return 1
}

# Ubuntu comes with wget and without curl, macOS the other way round.
download() {
  if has curl; then curl -fsSL "$1" -o "$2"
  elif has wget; then wget -q "$1" -O "$2"
  else fail 'Neither curl nor wget is installed.'; fi
}

sha256() { if has sha256sum; then sha256sum < "$1"; else shasum -a 256 < "$1"; fi | cut -d ' ' -f 1; }

# The new file is moved into its place in one step. bash goes on reading the old one, which matters for the files that are running.
put() {
  mkdir -p "$(dirname "$2")" && [ ! -d "$2" ] && cp -p "$1" "$2.new" && mv -f "$2.new" "$2" && return
  rm -f "$2.new"
  return 1
}

fail() {
  local f lost=''
  trap '' HUP INT TERM
  say 31 "The update did not work: $1"
  if [ -n "$changing" ]; then
    while IFS= read -r f; do
      [ -z "$f" ] || put "$kept/$f" "$here/$f" 2>/dev/null || lost="$lost $f,"
    done <<< "$old"
  fi
  if [ -n "$lost" ]; then say 31 "These files could not be put back. Copy them from the folder \"Previous version\":${lost%,}"
  else echo 'The game is as it was before.'; fi
  echo 'The latest version can also be downloaded at https://github.com/WeirDave/The-Ninth-Bell/releases/latest'
  exit 1
}

[ -f "$here/$game" ] || fail "\"$game\" is not in this folder. Extract the whole ZIP first."

# A clone is brought up to date by git. It refuses by itself if that would lose work.
if [ -e "$here/.git" ]; then
  say 36 'This folder is a git clone. Updating it with git...'
  has git || fail 'Git is not installed.'
  git -C "$here" pull --ff-only || fail 'Git could not update this folder.'
  say 32 "Done. This is version $(version_of "$here")."
  exit 0
fi

temp="$(mktemp -d "${TMPDIR:-/tmp}/TheNinthBell.XXXXXX")" || fail 'There is no room for the download.'
have="$(version_of "$here")"
say 36 'Looking for a new version...'
download "$latest" "$temp/release" || fail 'GitHub could not be reached.'
new="$(grep -o '"tag_name": *"[^"]*"' "$temp/release" | head -n 1 | sed 's/.*"v\{0,1\}\([^"]*\)"$/\1/')"
[[ "$new" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail 'GitHub gave an answer that cannot be read.'
if ! newer "$new" "$have"; then say 32 "This is the latest version, $have."; exit 0; fi

name="The-Ninth-Bell-$new.zip"
address() { grep -o '"browser_download_url": *"[^"]*"' "$temp/release" | sed 's/.*"\([^"]*\)"$/\1/' | grep "/$1\$" | head -n 1; }
zip_url="$(address "$name")"
sum_url="$(address "$name.sha256")"
[ -n "$zip_url" ] && [ -n "$sum_url" ] || fail "Version $new has no download yet. Try again in a few minutes."
has unzip || fail 'The program "unzip" is not installed.'

say 36 "Downloading version $new..."
zip="$temp/$name"
download "$zip_url" "$zip" && download "$sum_url" "$temp/sum" || fail 'The download was interrupted.'
sum="$(head -n 1 "$temp/sum" | cut -d ' ' -f 1 | tr 'A-F' 'a-f')"
[[ "$sum" =~ ^[0-9a-f]{64}$ ]] || fail 'The published checksum cannot be read.'
[ "$(sha256 "$zip")" = "$sum" ] || fail 'The download is damaged: it does not match its published checksum.'

# Nothing in the ZIP may lead out of the folder it is extracted to, or be a link.
names="$(unzip -Z1 "$zip")" && modes="$(unzip -Z "$zip")" || fail 'The ZIP cannot be read.'
if grep -qE '^/|(^|/)\.\.(/|$)|\\|:' <<< "$names"; then fail 'The ZIP contains an unsafe path.'; fi
if grep -q '^l' <<< "$modes"; then fail 'The ZIP contains a link.'; fi
unzip -q "$zip" -d "$temp/new" || fail 'The ZIP cannot be extracted.'
from="$temp/new/The Ninth Bell"
for f in "${needed[@]}"; do [ -f "$from/$f" ] || fail "The download is not complete: \"$f\" is missing."; done
[ "$(version_of "$from")" = "$new" ] || fail "The download is not version $new."

say 36 'Installing...'
files="$(cd "$from" && find . -type f | sed 's|^\./||' | LC_ALL=C sort)"
while IFS= read -r f; do
  [ -e "$here/$f" ] || continue
  put "$here/$f" "$kept/$f" || fail 'The old files could not be copied to the folder "Previous version".'
  old="$old$f"$'\n'
done <<< "$files"
changing=yes
while IFS= read -r f; do
  put "$from/$f" "$here/$f" || fail "\"$f\" could not be replaced."
done <<< "$files"
changing=''

say 32 "Done. The Ninth Bell is now version $new."
echo 'The files it replaced are in the folder "Previous version".'
echo 'Start the game the same way as before. If it is still open, close it first.'
exit 0
