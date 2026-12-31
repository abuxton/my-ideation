# my-mystery-miner

A very cheap "bitcoin miner" from an unknown seller. The mining isn't interesting. What it is, what its software does, and how to find out without trusting it, is.

## Try it

**Start here:** open [`index.html`](index.html) in a browser. It links every lesson, one step at a time, each with a short quiz at the end. The pages run nothing.

```bash
open index.html
```

The same lessons run in a terminal too. They're do-nothing lessons for a Mac: they explain each step, show the exact command, and run nothing unless you press `r`. Start with lesson 1, from this folder:

```bash
./lessons/01-look-inside/teach.sh --dry-run   # read it all, run nothing
./lessons/01-look-inside/teach.sh             # step by step
```

| Lesson | What it teaches |
|---|---|
| [Look inside a mystery miner](lessons/01-look-inside/README.md) | List the USB device, identify the chip, back up its software, explore the backup. Never writes to the board |
| [Put the original software back](lessons/02-put-it-back/README.md) | Only if you need it: **overwrite the board** with that backup, and check it matches |
| [Bitcoin, explained simply](lessons/03-bitcoin-explained/README.md) | What bitcoin is, as if you were five, and what chance this miner has. Needs no board |
| [Investigate the backup in a safe lab](lessons/04-safe-lab/README.md) | Take the backup apart in a locked-down container: programs, settings, files and servers. Needs no board |
| [Start clean with software you can check](lessons/05-clean-start/README.md) | **Erase the board**, install open-source NerdMiner and set it up safely, wallet address included |
| [Set up NMMiner with your eyes open](lessons/06-nmminer/README.md) | Compare the seller's copy with the maker's, install the maker's if you want, and set it up without losing the licence |
| [Tour the ports, then try them on a simulated board](lessons/07-ports-and-simulator/README.md) | What every socket and button is for, and a simulated ESP32 and screen to try them on. Needs the board only to look at |

## What it is

Read from photos of the board, and of its screen when it runs from a battery pack. Nobody has connected it to a computer yet.

| Part | Marking | What it does |
|---|---|---|
| Board | `ESP32-2432S028` | Hobby touchscreen board, known as the "Cheap Yellow Display" |
| Main chip | `ESP-32S` | ESP32 module with Wi-Fi and Bluetooth |
| USB chip | `WCH CH340C` | Turns USB into a serial port |
| Screen | `TPM408-2.8` | 2.8 inch touchscreen |
| Also | | USB-C, micro-USB, an empty microSD slot, RST and BOOT buttons. [Every port explained](lessons/07-ports-and-simulator/README.md#the-ports) |

**Software:** the screen says NMMiner v2.0.04, a "lottery" miner. The [maker's page](https://github.com/NMminer1024/NMMiner) lists this board. We haven't yet checked that it's what the maker publishes, which lesson 6 does, and we found no public source code. This board has a working licence.

**Setup hotspot:** when it starts, it makes its own Wi-Fi network, `nmap-2.4g`, with the password `12345678` on the screen. It waits there for someone to join and type in real Wi-Fi details, and restarts every few minutes until they do. Don't join it until you're ready for lesson 6. The maker's page gives the same network name but says there's no password, so this version differs from that guide.

## Switch between the two miners

The board holds one program at a time. **Make the backup first, while the licence is working.** It's the way back from everything here.

| You want | Do | What happens to the rest |
|---|---|---|
| NMMiner as it arrived | [Lesson 2](lessons/02-put-it-back/README.md) | Brings back the licence and the old settings |
| NerdMiner | [Lesson 5](lessons/05-clean-start/README.md) | Erases NMMiner and its licence from the board |
| The maker's own NMMiner | [Lesson 6](lessons/06-nmminer/README.md) | Keeps the settings. After NerdMiner, do lesson 2 first |

**Compare them:** run each for a day on the guest network and fill this in.

| | NerdMiner | NMMiner |
|---|---|---|
| Guesses a second, on its screen | | |
| Guesses a second, on the pool's website | | |
| Best difficulty in 24 hours | | |
| Servers it connected to, from the router | | |
| Anything you didn't expect | | |

## Rules until we know more

- Don't give the seller's software Wi-Fi details until lesson 6 says so, and don't join its `nmap-2.4g` hotspot or scan its QR code.
- Never type a wallet recovery phrase or private key into it, or anywhere it sends you. A miner only ever needs a public address.
- Don't install the seller's drivers or apps.
- Don't commit a backup. It can hold passwords, and this repo is public. `.gitignore` covers `backup/`, `firmware/` and `*.bin`.

## Next

- [ ] Do the lesson on the real board, and correct anything that doesn't match
- [ ] Investigate the backup with lesson 4: which servers it knows, and whose wallet is in it
- [ ] Compare the backup with the v2.0.04 the maker publishes, in lesson 6
- [ ] Set up both miners and fill in the comparison
- [ ] Try the ports in the simulator, with lesson 7
- [ ] Decide what to turn the board into

## Notes

- Lessons use the [do-nothing scripting template](https://github.com/abuxton/do-nothing-scripting-template). `do-nothing/` here is a link to [the shared copy](../../do-nothing/) of its tool at the top of this repo. If this idea moves to its own repo, replace the link with a real copy.
- The web pages are built. Change a lesson's `teach.sh`, `README.md` or `page.md`, then run `./do-nothing/do-nothing pages` in this folder.
- [Community notes on this board](https://github.com/witnessmenow/ESP32-Cheap-Yellow-Display)
- [NMMiner](https://github.com/NMminer1024/NMMiner), the software it says it runs
