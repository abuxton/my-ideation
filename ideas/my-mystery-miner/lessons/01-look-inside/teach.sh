#!/usr/bin/env bash
# Look inside a mystery miner
#   ./lessons/01-look-inside/teach.sh --help      what's covered, modes, keys
#   ./lessons/01-look-inside/teach.sh --dry-run   read the whole lesson, run nothing
#   ./lessons/01-look-inside/teach.sh             do it, step by step
LESSON="$(cd "$(dirname "$0")" && pwd)"
cd "$LESSON" || exit 1
until [ -f do-nothing/do-nothing.sh ] || [ "$PWD" = / ]; do cd ..; done
TOOL="$PWD/do-nothing/do-nothing.sh"
# Run from this idea's folder, so backup/ and the rest stay where git ignores them.
cd "$LESSON/../.." || exit 1
. "$TOOL" || exit 1

DN_TITLE="Look inside a mystery miner"
DN_DESC="Investigate a cheap ESP32 \"bitcoin miner\" from a Mac without trusting it. You will:
- list it as a USB device
- identify its chip and memory
- back up the software it came with
- explore that backup without running it
Nothing here writes to the board's storage or connects it to Wi-Fi."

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
  # ── Part 1: before you plug it in ──────────────────────────────────
  explain "What you have" \
"The back of the board says ESP32-2432S028. It's a hobby touchscreen board, not special mining hardware. Three parts matter here:
- ESP-32S: the computer, with Wi-Fi and Bluetooth
- a flash memory chip: holds its software and settings
- CH340C: turns USB into a serial port, a simple two-way text line
The screen says the software is NMMiner v2.0.04. That's only what it says about itself, so we copy the flash and look."

  explain "What could go wrong" \
"The CH340C can only be a serial port, so a genuine one can't act as a keyboard or a disk. The bigger risk is unknown software on your network. So, for now:
- don't give it Wi-Fi details
- don't type a wallet recovery phrase anywhere
- don't install the seller's drivers or apps
macOS has its own driver for this chip."

  explain "Its setup hotspot: don't join it" \
"When this board starts normally, it makes its own Wi-Fi network and waits:
- the network is called nmap-2.4g
- the password is 12345678, and it's on the screen
- the QR code is there for setup too, so don't scan it
- a countdown runs beneath it. At zero the board restarts and waits again
It wants you to join, then type in your real Wi-Fi details. Don't do either. This isn't your network, and the board isn't on yours. Its name is in the maker's public guide and the password is easy to guess, so anyone nearby could join. Unplug the board when you're not using it. Holding BOOT as you plug in, as we do below, stops the hotspot from starting."

  cmd "Check you have Python 3.10 or newer" \
"Our tools need it. If you see an older version, or an error, run 'brew install python', open a new terminal and check again." \
"python3 --version"

  cmd "Make a private place for the tools" \
"A virtual environment (.venv/) keeps the tools inside this folder, so deleting it removes them. --clear empties any existing .venv first." \
"python3 -m venv --clear .venv"

  cmd "Install esptool" \
"esptool is made by Espressif, who make the ESP32. It talks to the chip over USB. This downloads it from PyPI, Python's package site. You should see v5.7.0." \
"$PY -m pip install esptool==5.7.0 && .venv/bin/esptool version"

  # ── Part 2: list it ────────────────────────────────────────────────
  cmd "List your serial ports without the board" \
"This is the 'before' picture. macOS shows each serial port as a file in /dev whose name starts with cu. You may see Bluetooth-Incoming-Port and a few others. Remember what's here." \
"ls /dev/cu.*"

  explain "What the BOOT button does" \
"When an ESP32 starts, it checks one pin. The BOOT button holds that pin low, and then the chip waits for instructions instead of starting its software. That waiting program, the bootloader, is built into the chip, so the seller can't have changed it."

  manual "Plug it in with BOOT held down" \
"BOOT is the lower of the two small buttons, below RST.
1. Hold BOOT down.
2. Plug in one USB cable, one that carries data.
3. Count to two, then let go.
4. If macOS asks to allow the accessory, allow it.
The miner's own screens should NOT appear. A blank or evenly lit screen is fine. If they do appear, its hotspot is on too, so unplug it and try again.

Unplug it and stop if you see any of these, because this board shouldn't do them:
- Keyboard Setup Assistant opens
- a new disk appears
- a new network connection appears"

  cmd "List your serial ports again" \
"Compare this with the first list. You should see one new name containing 'usbserial' or 'wchusbserial'. If not, try another cable: USB-A to USB-C is a good one to try. Hold BOOT each time you plug in." \
"ls /dev/cu.*"

  cmd "Ask the USB device who it is" \
"Every USB device gives a maker number and a product number. Look for VID:PID=1A86:7523. 1A86 is WCH, who make the CH340. A device can lie about its numbers, but these should match the chip on the board." \
"$PY -m serial.tools.list_ports -v"

  ask PORT "Which port is it?" \
"Type the new name from your list, starting with /dev/cu. If one is offered below, check it's the same." \
"$(first_port)"

  # ── Part 3: identify it ────────────────────────────────────────────
  cmd "Identify the chip and its memory" \
"esptool asks the bootloader what it's running on. You should see:
- an ESP32 chip type
- a MAC address, its unique network address
- a flash size, probably 4MB
The two no-reset options tell esptool not to restart the chip. esptool runs a small helper in the chip's temporary memory. It doesn't write to the flash." \
"$EST --port $(dn_q "$PORT") flash-id"

  # ── Part 4: back it up ─────────────────────────────────────────────
  cmd "Make a folder for the backup" \
"backup/ is in .gitignore, so git won't publish it. A backup can hold Wi-Fi passwords and wallet addresses." \
"mkdir -p backup"

  cmd "Copy all of the flash to your Mac" \
"This reads from address 0 to the end, and changes nothing on the board. 4MB takes about 6 minutes. The file is saved only at the end, so leave it connected. If a backup is already there, this stops with an error so you keep the original." \
"[ ! -e $BACKUP ] && $EST --port $(dn_q "$PORT") read-flash 0 ALL $BACKUP"

  cmd "Check the copy against the board" \
"The chip works out a fingerprint of its flash, and esptool compares it with your file. Look for a message that verification was successful. If they differ, delete the backup and copy it again." \
"$EST --port $(dn_q "$PORT") verify-flash 0 $BACKUP"

  manual "Unplug the board" \
"Pull out the USB cable. You don't need the board for the rest of this lesson."

  cmd "Protect the backup" \
"chmod a-w makes the file read-only. shasum works out its fingerprint, and tee shows it and saves it beside the backup. Lesson 2 uses it to prove the file hasn't changed. Keep a copy somewhere else too." \
"chmod a-w $BACKUP && shasum -a 256 $BACKUP | tee $BACKUP.sha256"

  # ── Part 5: explore the copy ───────────────────────────────────────
  explain "How the flash is laid out" \
"The flash is divided up like a disk. A table at address 0x8000 lists the parts, called partitions:
- app: a program the chip can run
- nvs: saved settings, often including Wi-Fi details
- spiffs, littlefs or fat: a small filesystem
- ota: which app to start after an update
Your backup is only data on your Mac. Reading it can't run it."

  cmd "Explore the backup" \
"The script prints itself first, then its report:
- the partitions
- the name, version and build date of each app
- web addresses, servers and bitcoin addresses in the text
Names like NerdMiner or 'stratum' point to mining software. Many links come from ordinary code libraries. If there's no partition table, the flash may be encrypted." \
"$(show_and_run "$PY" 01_explore.py "$BACKUP")"

  cmd "Search the text yourself (q to stop)" \
"strings shows every readable piece of text, with its address in hex. Type /pool or /wallet and press Enter to search, n for the next match, and q to quit. Settings can include passwords, so take care when sharing this." \
"strings -a -n 6 -t x $BACKUP | less"

  explain "Recap" \
"You identified the board and copied its software without starting it. Keep:
- $BACKUP, private and read-only
- $BACKUP.sha256, its fingerprint
- the explore report
Next, find out who the servers and wallet addresses belong to. Keep the board off your Wi-Fi until you know. Lesson 4 takes the backup apart in a safe lab. If you ever replace the software, lesson 2 puts the original back."
}

dn_main "$@"
