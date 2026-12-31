#!/usr/bin/env bash
# Set up NMMiner with your eyes open
#   ./lessons/06-nmminer/teach.sh --help      what's covered, modes, keys
#   ./lessons/06-nmminer/teach.sh --dry-run   read the whole lesson, run nothing
#   ./lessons/06-nmminer/teach.sh             do it, step by step
LESSON="$(cd "$(dirname "$0")" && pwd)"
cd "$LESSON" || exit 1
until [ -f do-nothing/do-nothing.sh ] || [ "$PWD" = / ]; do cd ..; done
TOOL="$PWD/do-nothing/do-nothing.sh"
# Run from this idea's folder, so backup/ and the rest stay where git ignores them.
cd "$LESSON/../.." || exit 1
. "$TOOL" || exit 1

DN_TITLE="Set up NMMiner with your eyes open"
DN_DESC="NMMiner is the software the board came with. Find out if the seller's copy is the
maker's own, install the maker's copy if you want to, and set it up. You will:
- check your backup, which protects your licence
- download the maker's files and check their fingerprint
- compare them with what the seller installed
- optional: write the maker's files to the board, keeping your licence
- set it up with your own address, on a guest network
One step writes to the board, and its title says so."

PY=".venv/bin/python"
# Never reset the chip: a reset is what would start the software on it.
EST=".venv/bin/esptool --before no-reset --after no-reset"
BACKUP="backup/miner-backup.bin"
RAR="firmware/nmminer-v2.0.04.rar"
RELEASE="https://github.com/NMminer1024/NMMiner/releases"

# The first USB serial port, to offer as the default answer.
first_port() {
  local port
  [ "$DN_MODE" = "export" ] && return   # keep this Mac's port name off the web page
  for port in /dev/cu.*usbserial*; do
    [ -e "$port" ] && { echo "$port"; return; }
  done
}

dn_steps() {
  # ── Part 1: before you start ───────────────────────────────────────
  explain "Two ways to run NMMiner" \
"The board holds one program at a time. For NMMiner you can use:
- the copy it came with. If NerdMiner is on the board now, lesson 2 puts NMMiner back, licence included
- the maker's copy, version 2.0.04, which you install in Part 3
It's the same version, so compare them first. If they match, there's nothing to gain by installing it again."

  explain "Look after your licence" \
"NMMiner needs a paid licence to mine, and it's tied to this one board. The maker says updating keeps it. We don't know where on the board it's stored, so:
- have a backup from a time when the licence was working
- never erase the whole board on the way to NMMiner
If you activated the licence after making your backup, make a new backup first. The README shows how."

  explain "Why it keeps restarting" \
"With no Wi-Fi, NMMiner shows its setup page and counts down. In your photo it was at 178 seconds. When it reaches zero it restarts and waits again. That looks like it's working as designed, and it should stop once it has Wi-Fi.

There's also a reported fault on boards like this, and it looks different: a countdown of about 10 seconds that nobody started, then a factory reset, even with Wi-Fi set. If you see that, unplug it and go back to your backup."

  cmd "Check your backup is safe" \
"You must see 'miner-backup.bin: OK'. If you don't, stop and do lesson 1 first." \
"shasum -a 256 -c $BACKUP.sha256"

  cmd "Check esptool is still here" \
"You should see v5.7.0. If you deleted .venv, do the Python and esptool steps of lesson 1 again." \
".venv/bin/esptool version"

  # ── Part 2: is the seller's copy the real one? ─────────────────────
  cmd "Download the maker's files" \
"This gets version 2.0.04, the one on your screen, from the maker's page on GitHub. It's about 42MB, because it covers every board they support. Nothing runs." \
"mkdir -p firmware && curl --fail --location --output $RAR $RELEASE/download/v2.0.04/firmware.rar"

  cmd "Check their fingerprint" \
"You should see 'OK'. If it says FAILED, delete the file and don't use it." \
"cat $LESSON/nmminer.sha256 && shasum -a 256 -c $LESSON/nmminer.sha256"

  guide "$RELEASE/tag/v2.0.04" "Compare it with the maker's page" \
"Don't just trust this lesson. On the page, open Assets and find firmware.rar. The sha256 beside it should match the one you just saw. It starts 4d666d7e and ends e34f1d7d."

  cmd "Unpack them" \
"It's a RAR file, which the Mac's own tar can usually open. If you see an error, the README has another way. The first part checks the fingerprint again, so a changed file is never unpacked." \
"shasum -a 256 -c $LESSON/nmminer.sha256 && mkdir -p firmware/nmminer-unpacked && tar -xf $RAR -C firmware/nmminer-unpacked"

  cmd "Pick out the files for this board" \
"The board is sold with one of two screens, called ST7789 and ILI9341, and each has its own set of files. You should see two 'Ready' lines." \
"$(show_and_run "bash" 01_pick.sh)"

  cmd "Compare them with the seller's copy" \
"This is the interesting one. It compares the maker's files with your backup:
- MATCH: the seller's program is the maker's own, and you learn which screen you have
- NO MATCH: it's another build, or somebody changed it. Look at it in lesson 4
The firmware line decides it. A different bootloader is worth a note too, because it runs first. The littlefs and boot_app0 files can change in normal use, so differences there prove nothing." \
"$(show_and_run "$PY" 02_compare.py "$BACKUP" firmware/nmminer/st7789 firmware/nmminer/ili9341)"

  explain "Do you need to install it?" \
"- It matched, and NMMiner is on the board: skip to the 'Get a guest network ready' step.
- It matched, but NerdMiner is on the board: use lesson 2, then come back to that step.
- It didn't match, and you want the maker's version: carry on.
A match means the seller didn't change the program. It doesn't mean the program is harmless: we found no public source code for it."

  # ── Part 3: install the maker's copy ───────────────────────────────
  manual "Plug the board in with BOOT held down" \
"Skip this part if you decided not to install. Otherwise:
1. Unplug any other ESP32 or Arduino boards.
2. Hold BOOT, the lower of the two small buttons.
3. Plug in one USB cable.
4. Count to two, then let go."

  cmd "List the USB serial ports" \
"Find the one with VID:PID=1A86:7523. Its name starts with /dev/cu." \
"$PY -m serial.tools.list_ports -v"

  ask PORT "Which port is it?" \
"Type its name. If one is offered below, check it's the same. If you're not installing, type none." \
"$(first_port)"

  ask SCREEN "Which screen does it have?" \
"Type st7789 or ili9341. If the comparison named one, use that. If not, try st7789: the maker says boards with its miner logo have that one, and yours has the logo." \
"st7789"

  cmd "OVERWRITE the program with the maker's copy" \
"This is the step that writes. It replaces NMMiner's program and web page, and leaves the settings area alone, because the licence may be there. So this isn't a full clean: old settings stay until you change them.

It checks your backup, the download and the layout of the files first, and stops if anything is wrong. Leave the cable alone until it finishes. If it's interrupted, plug in with BOOT held and run it again." \
"shasum -a 256 -c $BACKUP.sha256 && shasum -a 256 -c $LESSON/nmminer.sha256 && $PY $LESSON/02_compare.py --layout firmware/nmminer/$(dn_q "$SCREEN") && cd firmware/nmminer/$(dn_q "$SCREEN") && ../../../$EST --port $(dn_q "$PORT") write-flash 0x1000 bootloader.bin 0x8000 partitions.bin 0xe000 boot_app0.bin 0x10000 firmware.bin 0x390000 littlefs.bin"

  manual "Unplug the board" \
"If you installed it, the maker's copy is on the board but hasn't started. Leave it unplugged while you get ready."

  # ── Part 4: set it up ──────────────────────────────────────────────
  manual "Get a guest network ready" \
"NMMiner's own web page has no password, so anyone on the same network can open it and see or change its settings. That makes a guest network more important here than for NerdMiner.
1. Turn on guest Wi-Fi in your router, with 2.4 GHz.
2. Give it a password you don't use anywhere else.
3. If there's a setting that stops guests seeing each other, turn it on after you've finished setting up."

  manual "Get a public address ready" \
"Use the wallet you made in lesson 5, or follow its 'Make a wallet, safely' step now. You need only the public address. Never type a recovery phrase or private key into the miner, its web page or a licence page."

  manual "Start it and join its hotspot" \
"Lesson 1 said not to join this hotspot. Now you're choosing to, with a guest network and an address ready.
1. Plug the board into a charger or battery pack, without touching BOOT.
2. On your phone, join nmap-2.4g. The password is on the screen.
3. A setup page should open. If not, visit http://192.168.4.1
You have about three minutes before it restarts. If it does, join again."

  manual "Change what's already filled in" \
"NMMiner fills in some answers for you, and they aren't yours:
- Wi-Fi: type your guest network's name and password
- wallet: it starts with somebody else's address. Replace it with yours, or you'll be mining for them
- if there's a second or fallback wallet, replace that too
- pool: solobtc.nmminer.com is the maker's own pool. It's fine to leave
Check the first and last six characters of the address against your wallet. Press Save, then wait 15 seconds and don't unplug it. It restarts by itself."

  # ── Part 5: watch it ───────────────────────────────────────────────
  explain "What it will connect to" \
"From the maker's own notes, expect:
- its pools: solobtc.nmminer.com and au.solobtc.nmminer.com
- a public leaderboard, ladder.nmminer.com, which ranks wallet addresses
- Binance, for prices
- a weather service
It also looks for other devices on its own network. If your router can list where a device connects, anything not on this list is worth a note."

  explain "Recap" \
"You know whether the seller's program is the maker's own, and NMMiner is set up with your address instead of theirs. Next:
- try the same with NerdMiner in lesson 5, and compare them. The main README has a table to fill in
- to come back to NMMiner after that, use lesson 2. It brings back your licence, but also the old settings, so set it up again
- unplug the board to stop it"
}

dn_main "$@"
