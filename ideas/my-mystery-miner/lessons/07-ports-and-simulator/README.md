# Tour the ports, then try them on a simulated board

What every socket and button on the board is for, and a simulated ESP32 and screen to try them on.

**Work in:** the `my-mystery-miner` folder. Type every command there, so that backups stay where git ignores them.

**You need:**

- the board to look at, unplugged
- for the simulator: Docker, set up in [lesson 4](../04-safe-lab/README.md), about 7 GB of free disk space and a 1.5 GB download
- Python 3
- about 40 minutes

**Tested:** the simulator, all seven stops and the start script ran on Linux. Nothing here has been run on a Mac yet, and the ports haven't been tested on the real board. The labels come from photos of it. The pin details come from other people's notes on this model.

![The simulated board at stop 6: the screen says IO35 reads 4095 after the knob is turned](simulator.png)

## Lesson

```bash
./lessons/07-ports-and-simulator/teach.sh --help      # what's covered, modes, keys
./lessons/07-ports-and-simulator/teach.sh --dry-run   # read it all, run nothing
./lessons/07-ports-and-simulator/teach.sh             # step by step
```

Just want the simulator? Start at the "Start Velxio" step: `--list` shows its number, and `--from` takes you there.

## The ports

Seen from the back, with the USB sockets at the bottom.

| Where | Label | Pins | What it could do | Watch out |
|---|---|---|---|---|
| Bottom right | `USB1`, `USB2` | through the CH340C | Power, and talking to a computer | One at a time. A USB-C to USB-C cable may not power it |
| Bottom left | `P5` | VIN, TX, RX, GND | 5 V in, or serial to another board | Not together with USB. TX and RX are shared with it |
| Left edge | `SPEA…`, partly hidden by the case | IO26, amplified | A small bare speaker | Neither pin is ground |
| Top left | `RST`, `BOOT` | EN, IO0 | Restart. BOOT can also be your own button | |
| Top right | `P3` | GND, IO35, IO22, IO21 | A knob or sensor on IO35 | IO35 only listens. IO21 is the screen's lamp |
| Below it | `CN1` | GND, IO22, IO27, 3.3V | I2C sensors, some RFID readers, lights | IO22 is shared with P3, and may not be connected on some boards |
| Right edge | `TF` | IO18, IO19, IO23, IO5 | microSD card | Use a blank one |
| Near CN1 | `LED1` | IO4, IO16, IO17 | Red, green and blue light | 0 is on |
| Front | light sensor | IO34 | Notice day and night | |
| Front | screen | IO14, IO13, IO12, IO15, IO2, lamp on IO21 | Pictures | |
| Front | touch | IO25, IO32, IO39, IO33, IO36 | Notice taps | |

**Every IO pin is 3.3 volts only.** 5 volts can kill the chip. Unplug the power before you connect anything.

Pin sources: [DeepBlueEmbedded](https://deepbluembedded.com/esp32-2432s028r-cheap-yellow-display-pinout-datasheet-schematic/), [espboards.dev](https://www.espboards.dev/esp32/cyd-esp32-2432s028/) and the [community notes](https://github.com/witnessmenow/ESP32-Cheap-Yellow-Display).

## Scripts

| Script | What it does | New idea |
|---|---|---|
| [`01_board_tour.py`](01_board_tour.py) | Runs on the simulated ESP32 and visits seven parts | Every part is only pins going on and off |
| [`02_wire_it.py`](02_wire_it.py) | Writes the wiring to `simulator/cyd-tour.vlx` | A circuit can be a list |
| [`03_start.sh`](03_start.sh) | Starts Velxio for this computer only | Software you download can run with less access |

## The simulator

[Velxio](https://github.com/davidmonterocrespo24/velxio) is open source (AGPL-3.0, free for personal use). It's the simulator behind the lesson pages in [pihut-advent](https://github.com/abuxton/pihut-advent/tree/main/web/player). There, the Pico runs inside the page. The open-source ESP32 runs in a helper program, so it can't go on a plain web page, and this lesson uses Velxio's own editor in a container.

- **It's pinned** to the exact copy we tested. Its author publishes it on [Docker Hub](https://hub.docker.com/r/davidmonterocrespo/velxio) for Intel and Apple chips.
- **It isn't your exact board.** The lesson lists every difference. The main one is that three of the screen's wires had to move.
- **Don't open the miner's firmware in it.** Velxio can load a firmware file and has simulated Wi-Fi. Keep the backup in [lesson 4's lab](../04-safe-lab/README.md).

## If something goes wrong

1. **The page doesn't open:** run `docker logs velxio` and paste the end of it into the project.
2. **"Port is already allocated":** something else is using port 3080. Stop it, then try again.
3. **The screen stays black:** wait 20 seconds. Then check that the program still says `SIMULATOR = True`, and run it again.
4. **BOOT does nothing:** hold the click a little longer.
5. **No beep:** click anywhere on the page first. Browsers block sound until you do.
