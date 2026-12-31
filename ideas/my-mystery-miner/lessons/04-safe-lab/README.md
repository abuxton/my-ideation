# Investigate the backup in a safe lab

Take the backup from [lesson 1](../01-look-inside/README.md) apart inside a locked-down container, to find out what the software is, what it has saved and who it talks to. Nothing from the backup is ever run.

**Work in:** the `my-mystery-miner` folder. Type every command there, so that backups stay where git ignores them.

**You need:**

- `backup/miner-backup.bin` and its fingerprint file, from lesson 1
- Docker: [Docker Desktop](https://docs.docker.com/desktop/setup/install/mac-install/) is the simplest on a Mac
- about 1 GB of free space
- about 30 minutes

You don't need the board.

**Tested:** on Linux with a made-up backup, not on a Mac or with a real one. The build of `binwalk`, `xxd` and `less` from Debian, and the steps that use them, couldn't be tested there.

## Lesson

```bash
./lessons/04-safe-lab/teach.sh --help      # what's covered, modes, keys
./lessons/04-safe-lab/teach.sh --dry-run   # read it all, run nothing
./lessons/04-safe-lab/teach.sh             # step by step
```

## What keeps it safe

| Wall | What it stops |
|---|---|
| No network | Anything phoning home, or reaching your other devices |
| Backup mounted read-only | Changes to your only copy |
| The lab's own system is read-only | Tools being tampered with |
| Ordinary user, no special powers | Taking control of the lab |
| `/work` is in memory, and programs in it can't be run | Running extracted code, or leaving it on your Mac |
| Memory and process limits | Hogging your Mac |

The walls are in [`01_start.sh`](01_start.sh). Building the lab does use the internet, but it can't see the backup. A container isn't a perfect wall. For software you believed was dangerous, a separate virtual machine would be stronger.

## What's in the lab

| Tool | What it tells you |
|---|---|
| [`02_split.py`](02_split.py) | The parts the backup is made of |
| `esptool image-info` | Each program's name, version, build date and whether it's complete |
| [`03_settings.py`](03_settings.py) | Saved settings, such as the pool, wallet and Wi-Fi name. Hides values with secret-looking names |
| [`04_files.py`](04_files.py) | The files in a LittleFS partition, such as the setup web page |
| `strings`, `grep` | Readable words |
| `binwalk`, `file` | Files hidden inside other files |
| `xxd`, `less` | The raw bytes |

**Left out on purpose:**

- **Ghidra or radare2:** they turn the program back into something like code. That's the next level, and only worth it if something here looks wrong.
- **An emulator:** it would run the software, and this lab never does.
- **Unpacking with binwalk:** unpacking strange files is riskier than listing them.

## If something goes wrong

1. **"Cannot connect to the Docker daemon":** Docker isn't running. Open Docker Desktop, wait for it to start and try again.
2. **"No backup yet":** do lesson 1 first, and run this lesson from the `my-mystery-miner` folder.
3. **The fingerprint file is missing:** [lesson 2's README](../02-put-it-back/README.md#if-something-goes-wrong) shows how to make one.
4. **"No such container: miner-lab":** the lab isn't running. Do the "Start the lab" step again, then "Split the backup".
5. **"bind source path does not exist":** Docker can't see this folder. In Docker Desktop, look under Settings, Resources, File sharing.
6. **"No partition table":** the flash may be encrypted. Then only the bootloader's own text is readable, and this lesson can't go further.
7. **"This isn't a LittleFS partition":** it may be SPIFFS, an older kind. `strings` will still show most of its text.
