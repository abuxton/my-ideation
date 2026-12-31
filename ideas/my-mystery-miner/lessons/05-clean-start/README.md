# Start clean with software you can check

Erase the board and install a fresh copy of [NerdMiner](https://github.com/BitMaker-hub/NerdMiner_v2), an open-source miner, then set it up safely to see how mining works.

**This erases the board and installs new third-party software.** It isn't your backup and it isn't the NMMiner software the board came with. [Lesson 2](../02-put-it-back/README.md) puts the original back.

**Work in:** the `my-mystery-miner` folder. Type every command there, so that backups stay where git ignores them.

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

## Keep your wallet safe

- The miner needs a **public address** and nothing else.
- Never give a recovery phrase or private key to a miner, a website or a person.
- Use a new wallet with nothing in it.
- Use a wallet where you hold the keys: BlueWallet, Sparrow or the Blockstream app (once called Green).
- Get it from its maker's own website.

You don't need to buy any bitcoin, and this isn't advice to.

## NerdMiner or NMMiner?

You can try both, one at a time. [Lesson 6](../06-nmminer/README.md) covers NMMiner.

| | NerdMiner (this lesson) | NMMiner (lesson 6) |
|---|---|---|
| Source code | Public | None that we found |
| Cost | Free | [A paid licence, tied to the board](https://wiki.nmminer.com/docs/getting-started/activate-licence) |
| Checking the download | A published fingerprint | A published fingerprint |
| Before you set it up | Won't mine without an address | [Filled in with somebody else's address](https://wiki.nmminer.com/docs/getting-started/first-configuration/) |

**If your board has a working NMMiner licence,** make sure your backup was made while it was working. This lesson erases the board, licence included, and the backup is how you get it back.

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
