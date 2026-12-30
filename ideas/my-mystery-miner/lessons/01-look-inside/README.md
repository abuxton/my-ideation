# Look inside a mystery miner

List a cheap ESP32 "bitcoin miner" on your Mac, identify its chip, back up its software and explore the backup, without running that software or trusting it.

**You need:**

- a Mac with Python 3.10 or newer
- the board, with no microSD card in it
- a USB cable that carries data
- about 20 minutes, 6 of them waiting for the copy

**Tested on hardware:** not yet. The explore script has been tested on a made-up backup, and the rest checked against [Espressif's esptool documentation](https://docs.espressif.com/projects/esptool/en/latest/esp32/).

## Lesson

```bash
./lessons/01-look-inside/teach.sh --help      # what's covered, modes, keys
./lessons/01-look-inside/teach.sh --dry-run   # read it all, run nothing
./lessons/01-look-inside/teach.sh             # step by step
```

Run these from the `my-mystery-miner` folder.

## Scripts

| Script | What it does | New idea |
|---|---|---|
| [`01_explore.py`](01_explore.py) | Reports what's in a flash backup | A program is data until something runs it |

## If something goes wrong

1. **No new port appears:** try another cable, then the board's other USB socket. Use one socket at a time, and hold BOOT as you plug in.
2. **"Failed to connect":** the chip isn't waiting in its bootloader. Unplug it, hold BOOT, plug it in again and retry the step.
3. **"Port is busy" or "Resource busy":** something else has the port open. Close any serial monitor, Arduino IDE or browser flashing page.
4. **The copy stops partway:** no file was saved. Unplug, hold BOOT, plug in and start the copy again.
5. **"No matching distribution found for esptool":** `python3` is older than 3.10. Run `brew install python`, open a new terminal and make `.venv` again.
6. **The miner's own screens appear:** it started normally. Unplug it and plug it in again with BOOT held. It can't use your Wi-Fi without your details.

## Put the original software back

Only needed if you replace it later. This **overwrites everything on the board** with your backup, untrusted software included. Plug in with BOOT held and use your own port name:

```bash
.venv/bin/esptool --port /dev/cu.usbserial-XXXX --after no-reset write-flash 0 backup/miner-backup.bin
```
