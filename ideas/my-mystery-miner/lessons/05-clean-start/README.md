# Start clean with software you can check

Erase the board and install a fresh copy of [NerdMiner](https://github.com/BitMaker-hub/NerdMiner_v2), an open-source miner, then set it up safely to see how mining works.

**This erases the board and installs new third-party software.** It isn't your backup and it isn't the NMMiner software the board came with. [Lesson 2](../02-put-it-back/README.md) puts the original back.

**You need:**

- lesson 1 finished, with the backup and its fingerprint in `backup/`. The erase step won't run without them
- the board, and a USB cable that carries data
- a phone charger or battery pack
- a phone or computer for a wallet app
- a guest Wi-Fi network with 2.4 GHz
- about 45 minutes

**Tested on hardware:** not yet. The steps have been run with a stand-in for the board and the download. The real NerdMiner file hasn't been downloaded or tried on this board.

## Lesson

```bash
./lessons/05-clean-start/teach.sh --help      # what's covered, modes, keys
./lessons/05-clean-start/teach.sh --dry-run   # read it all, run nothing
./lessons/05-clean-start/teach.sh             # step by step
```

Run these from the `my-mystery-miner` folder.

## Keep your wallet safe

- The miner needs a **public address** and nothing else.
- Never give a recovery phrase or private key to a miner, a website or a person.
- Use a new wallet with nothing in it.
- Use a wallet where you hold the keys: BlueWallet, Sparrow or the Blockstream app (once called Green).
- Get it from its maker's own website.

You don't need to buy any bitcoin, and this isn't advice to.

## Why not a clean copy of NMMiner?

| | NerdMiner | NMMiner |
|---|---|---|
| Source code | Public | None that we found |
| Cost | Free | [A paid licence, tied to the board](https://wiki.nmminer.com/docs/getting-started/activate-licence) |
| Checking the download | A published fingerprint | None that we found |
| Installing | A file and esptool | The maker's [web page](https://flash.nmminer.com/), in Chrome or Edge |
| Known problems | Not tried on this board yet | [A report of v2.0.04 restarting endlessly](https://github.com/NMminer1024/NMMiner/issues/194) on a two-USB board like this |

If you do want NMMiner, know that its [local web interface has no password](https://github.com/NMminer1024/NMMiner/blob/main/docs/api-reference.md), so anyone on the same network can see and change its settings. Use a guest network. The board may already have a licence from the seller, saved in your backup.

## If something goes wrong

1. **The backup check fails:** do [lesson 1](../01-look-inside/README.md) first. If you have a backup but no fingerprint file, [lesson 2's README](../02-put-it-back/README.md#if-something-goes-wrong) shows how to make one.
2. **The download's fingerprint says FAILED:** delete the `firmware` folder and download it again. If it still fails, don't install it.
3. **"Failed to connect":** unplug, hold BOOT, plug in again and retry the step.
4. **The screen is blank, or its colours or direction are wrong:** boards that look the same can have different screens. The other version of the file is `ESP32-2432S028R_factory.bin`, on the same page. Its fingerprint is `e7aece42f24ad7fd4146b94eeb28d04de7ce27f0c45e19be1bf38ad39ce0582c`.
5. **It never joins the Wi-Fi:** check the network offers 2.4 GHz, and the name and password are exact. Capitals matter.
6. **You want the original back:** do lesson 2.

## Wipe it

This removes the miner, your Wi-Fi password and your address from the board. Plug in with BOOT held and use your own port name:

```bash
.venv/bin/esptool --before no-reset --after no-reset --port /dev/cu.usbserial-XXXX erase-flash
```

The screen stays blank until you install something.
