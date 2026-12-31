#!/usr/bin/env bash
# Start clean with software you can check
#   ./lessons/05-clean-start/teach.sh --help      what's covered, modes, keys
#   ./lessons/05-clean-start/teach.sh --dry-run   read the whole lesson, run nothing
#   ./lessons/05-clean-start/teach.sh             do it, step by step
LESSON="$(cd "$(dirname "$0")" && pwd)"
cd "$LESSON" || exit 1
until [ -f do-nothing/do-nothing.sh ] || [ "$PWD" = / ]; do cd ..; done
TOOL="$PWD/do-nothing/do-nothing.sh"
# Run from this idea's folder, so backup/ and the rest stay where git ignores them.
cd "$LESSON/../.." || exit 1
. "$TOOL" || exit 1

DN_TITLE="Start clean with software you can check"
DN_DESC="ERASE the board and install a fresh copy of NerdMiner, an open-source miner, so you
can learn how mining is set up. This is new software, not your backup. You will:
- check your backup is safe, because the board is wiped
- download the software and check its fingerprint
- erase the board and install it
- make a wallet address safely, and set the miner up on a guest network
One step writes to the board, and its title says so."

PY=".venv/bin/python"
# Never reset the chip: a reset is what would start the software on it.
EST=".venv/bin/esptool --before no-reset --after no-reset"
SAVED="backup/miner-backup.bin.sha256"
RELEASE="https://github.com/BitMaker-hub/NerdMiner_v2/releases"
VERSION="nerdminer-release-V1.8.3"
FILE="ESP32_2432S028_2USB_factory.bin"

# The first USB serial port, to offer as the default answer.
first_port() {
  local port
  [ "$DN_MODE" = "export" ] && return   # keep this Mac's port name off the web page
  for port in /dev/cu.*usbserial*; do
    [ -e "$port" ] && { echo "$port"; return; }
  done
}

dn_steps() {
  # ── Part 1: what you're about to do ────────────────────────────────
  explain "What changes" \
"This wipes the seller's software and settings, and puts NerdMiner on instead. It isn't your backup, and it isn't the NMMiner software the board came with. We use NerdMiner because:
- its source code is public, so anyone can read what it does
- its makers publish a fingerprint for each download
- it's free, with no licence
Prefer to stay with NMMiner? That's lesson 6. The board holds one at a time.

Erasing removes NMMiner's licence from the board too. Lesson 2 brings it back, but only if your backup was made while the licence was working."

  explain "What it will connect to" \
"A miner has to go online to play. Once it's set up, expect it to talk to:
- a mining pool: public-pool.io, unless you change it
- websites for the bitcoin price and network figures
- a clock server, to know the time
The pool sees your home's internet address, as any website does, and the bitcoin address you type in. Open source means the code can be checked. It doesn't promise that anyone checked all of it, so it still goes on a guest network."

  cmd "Check your backup is safe" \
"You must see 'miner-backup.bin: OK'. If you don't, stop and do lesson 1 first. The step that erases the board checks this again, and won't run without it." \
"shasum -a 256 -c $SAVED"

  cmd "Check esptool is still here" \
"You should see v5.7.0. If you deleted .venv, do the Python and esptool steps of lesson 1 again." \
".venv/bin/esptool version"

  # ── Part 2: download it, and check it ──────────────────────────────
  cmd "Download the software" \
"This gets NerdMiner 1.8.3 for the version of this board with two USB sockets, straight from its makers' page on GitHub. It only saves a file: nothing runs." \
"mkdir -p firmware && curl --fail --location --output firmware/$FILE $RELEASE/download/$VERSION/$FILE"

  cmd "Check its fingerprint" \
"This compares the download with the fingerprint saved in this lesson. You should see 'OK'. If it says FAILED, delete the file and don't use it." \
"cat $LESSON/nerdminer.sha256 && shasum -a 256 -c $LESSON/nerdminer.sha256"

  guide "$RELEASE/tag/$VERSION" "Compare it with the makers' page" \
"Don't just trust this lesson. On the page, open Assets, choose to show them all, and find $FILE. The sha256 beside it should match the one you just saw. It starts ddc39f81 and ends 435688b."

  cmd "Look inside it before you install it" \
"This is lesson 1's explore script, on the new file. You should see a list of partitions and at least one app. Read the servers too: do they match what a miner needs?" \
"$PY lessons/01-look-inside/01_explore.py firmware/$FILE"

  # ── Part 3: install it ─────────────────────────────────────────────
  manual "Plug the board in with BOOT held down" \
"Unplug any other ESP32 or Arduino boards, so you can't erase the wrong one.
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
"You should see an ESP32, and the same MAC address as in lesson 1." \
"$EST --port $(dn_q "$PORT") flash-id"

  cmd "ERASE the board and install NerdMiner" \
"This is the step that writes. It wipes everything on the board, including the seller's settings, then installs the new software. It checks your backup and the download first, and stops if either is missing or has changed.

It takes a few minutes. Leave the cable alone until it finishes. You should see 'Hash of data verified'. If it's interrupted, plug in with BOOT held and run it again." \
"shasum -a 256 -c $SAVED && shasum -a 256 -c $LESSON/nerdminer.sha256 && $EST --port $(dn_q "$PORT") write-flash --erase-all 0 firmware/$FILE"

  cmd "Check the board matches the download" \
"Do this before the software starts. Look for a message that verification was successful." \
"$EST --port $(dn_q "$PORT") verify-flash 0 firmware/$FILE"

  manual "Unplug the board" \
"NerdMiner is installed, but it hasn't started. Leave it unplugged while you get an address ready."

  # ── Part 4: an address for the prize ───────────────────────────────
  explain "Do you need a wallet?" \
"NerdMiner won't start mining without a bitcoin address: the letterbox from lesson 3, where a prize would go. You don't need an account, a username or any bitcoin. A free wallet app makes an address for you. Use one where you hold the keys:
- BlueWallet, on a phone
- Sparrow, on a computer
- the Blockstream app, which used to be called Green, on either
Winning is so unlikely that this is for learning, not earning."

  manual "Make a wallet, safely" \
"Do this on your phone or Mac, never on the board.
1. Get the app from a link on its maker's own website. Fake wallet apps exist.
2. Make a new wallet, just for this. Don't reuse one that holds money.
3. Write the recovery phrase on paper. Don't photograph it, type it anywhere else or put it in a chat, this one included.
4. Tap Receive and copy the address. It usually starts with bc1."

  explain "The one rule that matters" \
"Two things come out of a wallet, and they are not alike:
- the address is public. It's the ONLY thing the miner needs
- the recovery phrase and private keys are secret. They are the money
Nothing about mining needs the secret ones. If a miner, website, app or helpful stranger asks for them, it's a scam. This lesson never asks for either: you'll type the address into the miner's own page, not here."

  # ── Part 5: set it up ──────────────────────────────────────────────
  manual "Get a guest network ready" \
"Most routers can make a guest Wi-Fi network, which keeps visitors away from your other devices.
1. Turn it on in your router's app or settings.
2. Give it a password you don't use anywhere else, because the miner will store it.
3. Make sure it offers 2.4 GHz. This board can't use 5 GHz.
No guest network? Read the rest, but don't put the miner on your main one."

  manual "Start it and join its hotspot" \
"1. Plug the board into a phone charger or battery pack, without touching BOOT.
2. Wait for NerdMiner's setup screen.
3. On your phone, join the Wi-Fi network NerdMinerAP. The password is MineYourCoins.
4. A setup page should open. If not, visit http://192.168.4.1
This hotspot is fine to join because you chose this software and checked it. If you see nmap-2.4g instead, the old software is still there, so stop."

  manual "Fill in the setup page" \
"Type in:
- your guest network's name and password
- your bitcoin address, the public one
Leave the pool as public-pool.io and its port as they are. If the page asks for a password for the pool, leave it as x.
Check the first and last six characters of the address against your wallet, then save. The board restarts and joins the guest network."

  # ── Part 6: watch it, and undo it ──────────────────────────────────
  explain "What to watch" \
"The screen turns lesson 3 into numbers:
- hashrate: guesses each second
- shares: near misses, sent to the pool to prove it's trying
- best difficulty: its luckiest guess so far
- valid blocks: pages won. Expect this to stay at 0
You can type your address into the pool's website to see your miner there. So can anyone who knows the address, which is another reason to use a new one."

  explain "Recap" \
"The board now runs software you chose, checked and set up. To finish:
- unplug it to stop it
- keep your backup. Lesson 2 puts NMMiner back, licence included
- before giving the board away, erase it, because it stores your guest Wi-Fi password. This lesson's README shows how
Keep the recovery phrase on paper only."
}

dn_main "$@"
