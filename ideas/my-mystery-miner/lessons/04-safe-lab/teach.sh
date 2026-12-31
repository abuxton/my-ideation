#!/usr/bin/env bash
# Investigate the backup in a safe lab
#   ./lessons/04-safe-lab/teach.sh --help      what's covered, modes, keys
#   ./lessons/04-safe-lab/teach.sh --dry-run   read the whole lesson, run nothing
#   ./lessons/04-safe-lab/teach.sh             do it, step by step
LESSON="$(cd "$(dirname "$0")" && pwd)"
cd "$LESSON" || exit 1
until [ -f do-nothing/do-nothing.sh ] || [ "$PWD" = / ]; do cd ..; done
TOOL="$PWD/do-nothing/do-nothing.sh"
# Run from this idea's folder, so backup/ and the rest stay where git ignores them.
cd "$LESSON/../.." || exit 1
. "$TOOL" || exit 1

DN_TITLE="Investigate the backup in a safe lab"
DN_DESC="Take the backup from lesson 1 apart inside a locked-down container. You will:
- build a lab with the right tools in it
- prove that it can't reach the internet or change your backup
- split the backup into its parts
- read its settings, files and servers
You don't need the board. Nothing from the backup is ever run."

IN="docker exec miner-lab"          # run something in the lab
SEE="docker exec -it miner-lab"     # the same, for things you scroll or type in

# Print one of the lesson's scripts, then run it inside the lab.
show_and_run_inside() { # file [arguments]
  local file="$LESSON/$1"
  shift
  printf '%s' "cat $file; echo '--- running in the lab ---'; $IN python /$file${*:+ $*}"
}

dn_steps() {
  # ── Part 1: build the lab ──────────────────────────────────────────
  explain "Why use a lab?" \
"The backup is only data, and reading data is mostly safe. But tools that pick apart strange files can have bugs, and a nasty file can be made to use them. So we do it in a container: a small, separate Linux system that can be thrown away.

A container isn't a perfect wall, but this one has very little to attack:
- no network
- your backup and these lessons, both read-only
- one small folder to write in, which vanishes at the end
- nothing in that folder can be run"

  explain "What's in the toolbox" \
"Each tool answers one question:
- 02_split.py: what parts is the backup made of?
- esptool: what is this program, and is it complete?
- 03_settings.py: what has it saved?
- 04_files.py: what files does it carry?
- strings and grep: what words are inside?
- binwalk and file: is anything else hidden in there?
- xxd: what do the raw bytes look like?
The numbered ones are short scripts in this lesson, so you can read them."

  cmd "Check Docker is running" \
"Docker runs containers. You should see a version for the client and one for the server. If there's no server, open Docker Desktop and try again. If there's no docker at all, this lesson's README says how to get it." \
"docker version"

  cmd "Check the backup is here and unchanged" \
"You should see 'miner-backup.bin: OK'. If there's no backup, do lesson 1 first." \
"shasum -a 256 -c backup/miner-backup.bin.sha256"

  cmd "Build the lab" \
"This prints the recipe, then downloads Linux, Python and the tools. It's the only step that uses the internet, and it can't see your backup. It takes a few minutes the first time." \
"cat $LESSON/Dockerfile; docker build --tag miner-lab $LESSON"

  # ── Part 2: start it, and test the walls ───────────────────────────
  cmd "Start the lab" \
"The script prints itself first. Read the list of options: each one takes something away from the lab. It replaces any lab that's already running." \
"$(show_and_run "bash" 01_start.sh)"

  cmd "Prove it can't reach the internet" \
"This tries to connect to a website from inside. It's meant to fail: you should see 'No network. Good.'" \
"$IN sh -c 'python -c \"import socket; socket.create_connection((\\\"example.com\\\", 443), 5)\" 2>/dev/null && echo \"It got out! Stop here.\" || echo \"No network. Good.\"'"

  cmd "Prove it can't change your backup" \
"This tries to add to the backup from inside. It's meant to fail too: you should see an error, then 'Backup is safe. Good.' The last line shows how the folder is attached: ro means read-only." \
"$IN sh -c '(echo oops >> /backup/miner-backup.bin) && echo \"It wrote to it! Stop here.\" || echo \"Backup is safe. Good.\"; grep -o \" /backup .* ro\" /proc/mounts'"

  # ── Part 3: take it apart ──────────────────────────────────────────
  cmd "Split the backup into parts" \
"You should see one line for each part, named after where it starts. From here on, you work on these copies inside the lab." \
"$(show_and_run_inside 02_split.py /backup/miner-backup.bin /work/parts)"

  cmd "Look at the programs" \
"esptool reads each app's label: its name, version and build date. Look for:
- a project name like NMMiner
- version v2.0.04, which is what the screen shows
- 'valid' beside the checksum and hash, which means it's complete
Valid doesn't mean trustworthy. An empty part gives an error, and that's fine." \
"$IN sh -c 'for part in /work/parts/*app*.bin /work/parts/*ota_*.bin /work/parts/*factory*.bin; do [ -f \"\$part\" ] && echo \"== \$part\" && esptool image-info \"\$part\"; done; true'"

  cmd "Read the saved settings" \
"The nvs part is the board's memory of its settings. Look for:
- a pool: the server it mines with
- a wallet or user: who gets paid
- an ssid: a Wi-Fi network it has been told about
Passwords are hidden. If you never set the board up, anything here came from the maker or seller." \
"cat $LESSON/03_settings.py; echo '--- running in the lab ---'; $IN sh -c 'for part in /work/parts/*nvs*.bin; do echo \"== \$part\"; python /$LESSON/03_settings.py \"\$part\"; done'"

  cmd "Copy out its files" \
"NMMiner's notes mention a small filesystem called LittleFS, in a part named www or spiffs. It probably holds the setup web page. If neither part is LittleFS, the script says so." \
"cat $LESSON/04_files.py; echo '--- running in the lab ---'; $IN sh -c 'for part in /work/parts/*www*.bin /work/parts/*spiffs*.bin; do [ -f \"\$part\" ] && echo \"== \$part\" && python /$LESSON/04_files.py \"\$part\" /work/files; done; true'"

  # ── Part 4: look for clues ─────────────────────────────────────────
  cmd "Find servers and wallets" \
"This is lesson 1's explore script, run in the lab. For each server, ask: does a miner need this? Mining pools, clocks, prices and updates make sense. Anything else is worth a closer look." \
"$IN python /lessons/01-look-inside/01_explore.py /backup/miner-backup.bin"

  cmd "Search for words about Wi-Fi and passwords" \
"strings pulls out readable text, and grep keeps the lines you ask for. Look for the setup hotspot's name, nmap-2.4g. This search doesn't hide passwords, so check before sharing it. Change the words and try your own." \
"$IN sh -c 'strings -a -n 6 /backup/miner-backup.bin | grep -iE \"nmap|ssid|passw|wallet|update|licen\" | sort -u | head -n 60'"

  cmd "Look for anything hidden" \
"binwalk looks for files packed inside other files, such as images and archives. Expect lots of false alarms: it's guessing from a few bytes. We only list what it finds, and never unpack it." \
"$IN binwalk /backup/miner-backup.bin | head -n 60"

  cmd "See the raw bytes (q to stop)" \
"xxd shows the partition table as it really is. The left side is the address, the middle is the bytes and the right side is the same bytes as text. Each entry starts with aa50. Can you spot the names?" \
"$SEE sh -c 'xxd -s 0x8000 -l 512 /backup/miner-backup.bin | less'"

  cmd "Explore on your own (type exit to leave)" \
"This opens a command line inside the lab. Your parts are in /work/parts and the files in /work/files. Try 'ls -R /work' or 'file /work/files/*'. You can't break anything that matters." \
"$SEE bash"

  # ── Part 5: tidy up ────────────────────────────────────────────────
  cmd "Throw the lab away" \
"This stops the lab and deletes everything it made. Your backup stays. To come back later, start again at the 'Start the lab' step." \
"docker rm -f miner-lab"

  explain "Recap" \
"You took unknown software apart without running it. Write down:
- its name, version and build date
- the servers it knows
- any wallet address that isn't yours
- anything you can't explain
'I found nothing bad' isn't the same as 'it's safe', because reading text can't show everything a program does. Keep the board off your Wi-Fi. To delete the tools too, run 'docker rmi miner-lab'."
}

dn_main "$@"
