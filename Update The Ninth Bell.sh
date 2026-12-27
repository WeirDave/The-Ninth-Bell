#!/bin/bash
# Brings this copy of the game up to the latest release on Linux. Windows uses "Update The Ninth Bell.bat". The work is done by "updater.sh".
bash "$(dirname "$0")/updater.sh"
code=$?
# Some terminals close as soon as this ends, and nobody could read what it said.
[ ! -t 0 ] || read -r -p "Press Enter to finish. "
exit $code
