#!/usr/bin/env bash
# Put the original software back
#   ./lessons/02-put-it-back/teach.sh --help      what's covered, modes, keys
#   ./lessons/02-put-it-back/teach.sh --dry-run   read the whole lesson, run nothing
#   ./lessons/02-put-it-back/teach.sh             do it, step by step
LESSON="$(cd "$(dirname "$0")" && pwd)"
cd "$LESSON" || exit 1
until [ -f do-nothing/do-nothing.sh ] || [ "$PWD" = / ]; do cd ..; done
TOOL="$PWD/do-nothing/do-nothing.sh"
# Run from this idea's folder, so backup/ and the rest stay where git ignores them.
cd "$LESSON/../.." || exit 1
. "$TOOL" || exit 1

DN_TITLE="Put the original software back"
DN_DESC="Only if you need it: this OVERWRITES the board with the backup from lesson 1. You will:
- check the backup hasn't changed
- write it to the board
- check the board matches it
One step writes to the board, and its title says so."

PY=".venv/bin/python"
# Never reset the chip: a reset is what would start the miner's own software.
EST=".venv/bin/esptool --before no-reset --after no-reset"
BACKUP="backup/miner-backup.bin"

# The first USB serial port, to offer as the default answer.
first_port() {
  local port
  [ "$DN_MODE" = "export" ] && return   # keep this Mac's port name off the web page
  for port in /dev/cu.*usbserial*; do
    [ -e "$port" ] && { echo "$port"; return; }
  done
}

dn_steps() {
  # ── Part 1: decide, and check the backup ───────────────────────────
  explain "When you'd do this" \
"You've put other software on the board and want it back as it arrived. If you haven't changed the board, you don't need this lesson.

It has two costs:
- everything on the board now is erased, so save your own code first
- the seller's untrusted software comes back, with its saved settings
The rules from lesson 1 apply again: no Wi-Fi details, and no wallet recovery phrases."

  explain "What can go wrong" \
"If the cable comes loose halfway, the software on the board will be broken but the board won't be. The bootloader you reach with the BOOT button is built into the chip and can't be overwritten, so you can always start again. The backup is only read, never changed."

  cmd "Check the backup hasn't changed" \
"Lesson 1 saved the backup's fingerprint beside it. This works it out again and compares them. You should see 'miner-backup.bin: OK'. Don't go on if it says FAILED. If the fingerprint file is missing, see this lesson's README." \
"shasum -a 256 -c $BACKUP.sha256"

  cmd "Check esptool is still here" \
"You should see v5.7.0. If you deleted .venv, do the Python and esptool steps of lesson 1 again." \
".venv/bin/esptool version"

  # ── Part 2: connect ────────────────────────────────────────────────
  manual "Plug it in with BOOT held down" \
"Unplug any other ESP32 or Arduino boards, so you can't overwrite the wrong one.
1. Hold BOOT, the lower of the two small buttons.
2. Plug in one USB cable.
3. Count to two, then let go."

  cmd "List the USB serial ports" \
"Find the one with VID:PID=1A86:7523. Its name starts with /dev/cu." \
"$PY -m serial.tools.list_ports -v"

  ask PORT "Which port is it?" \
"Type its name. If one is offered below, check it's the same." \
"$(first_port)"

  cmd "Check it's the right board" \
"You should see an ESP32, and the same MAC address and flash size as in lesson 1. The flash size should match the backup's size, which is listed last: 4194304 bytes is 4MB." \
"$EST --port $(dn_q "$PORT") flash-id && wc -c $BACKUP"

  # ── Part 3: write it back ──────────────────────────────────────────
  cmd "OVERWRITE the board with the backup" \
"This is the step that writes. It replaces everything on the board, and you can't undo it. Press s to skip or q to quit if you're not sure.

It takes up to about 6 minutes. Leave the cable alone until it finishes. esptool refuses if the backup is too big for the board. You should see 'Hash of data verified' at the end." \
"$EST --port $(dn_q "$PORT") write-flash 0 $BACKUP"

  cmd "Check the board matches the backup" \
"Do this before the software starts, because it may save new settings as it runs. Look for a message that verification was successful. If it failed, write it again." \
"$EST --port $(dn_q "$PORT") verify-flash 0 $BACKUP"

  # ── Part 4: finish ─────────────────────────────────────────────────
  manual "Unplug the board" \
"The original software is back, but it hasn't started. It starts the next time the board gets power without BOOT held, from any USB socket or charger."

  explain "Recap" \
"The board holds what it held when you backed it up. Keep the backup and its fingerprint, so you can do this again. If you start the software to look at it, a phone charger keeps it away from your Mac. Don't give it Wi-Fi details."
}

dn_main "$@"
