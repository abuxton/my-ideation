# my-mystery-miner

A very cheap "bitcoin miner" from an unknown seller. The mining isn't interesting. What it is, what software it came with, and how to find out without trusting it, is.

## Try it

Do-nothing lessons for a Mac: they explain each step, show the exact command, and run nothing unless you press `r`. Start with lesson 1, from this folder:

```bash
./lessons/01-look-inside/teach.sh --dry-run   # read it all, run nothing
./lessons/01-look-inside/teach.sh             # step by step
```

| Lesson | What it teaches |
|---|---|
| [Look inside a mystery miner](lessons/01-look-inside/README.md) | List the USB device, identify the chip, back up its software, explore the backup. Never writes to the board |
| [Put the original software back](lessons/02-put-it-back/README.md) | Only if you need it: **overwrite the board** with that backup, and check it matches |
| [Bitcoin, explained simply](lessons/03-bitcoin-explained/README.md) | What bitcoin is, as if you were five, and what chance this miner has. Needs no board |

## What it is

Read from photos of the board. Nobody has connected it yet.

| Part | Marking | What it does |
|---|---|---|
| Board | `ESP32-2432S028` | Hobby touchscreen board, known as the "Cheap Yellow Display" |
| Main chip | `ESP-32S` | ESP32 module with Wi-Fi and Bluetooth |
| USB chip | `WCH CH340C` | Turns USB into a serial port |
| Screen | `TPM408-2.8` | 2.8 inch touchscreen |
| Also | | USB-C, micro-USB, an empty microSD slot, RST and BOOT buttons |

The software on it is unknown. NerdMiner, or something like it, is a guess.

## Rules until we know more

- Don't give it Wi-Fi details.
- Don't type a wallet recovery phrase into it, or anywhere it sends you.
- Don't install the seller's drivers or apps.
- Don't commit a backup. It can hold passwords, and this repo is public. `.gitignore` covers `backup/` and `*.bin`.

## Next

- [ ] Do the lesson on the real board, and correct anything that doesn't match
- [ ] Work out what the software is, which servers it contacts and whose wallet it mines for
- [ ] Decide what to turn the board into

## Notes

- Lessons use the [do-nothing scripting template](https://github.com/abuxton/do-nothing-scripting-template). `do-nothing/` is a copy of its tool, so this folder stands alone.
- [Community notes on this board](https://github.com/witnessmenow/ESP32-Cheap-Yellow-Display)
- [NerdMiner v2](https://github.com/BitMaker-hub/NerdMiner_v2), the likeliest software to compare it with
