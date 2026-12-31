# Put the original software back

Overwrite the board with the backup you made in [lesson 1](../01-look-inside/README.md), so that it holds what it did when it arrived. You only need this if you've replaced the software and want the original again.

**This erases everything on the board now, and it brings the seller's untrusted software back.** Save your own code first. Afterwards, the [rules](../../README.md#rules-until-we-know-more) apply again.

**Work in:** the `my-mystery-miner` folder. Type every command there, so that backups stay where git ignores them.

**You need:**

- lesson 1 finished, with `backup/miner-backup.bin` and `backup/miner-backup.bin.sha256`
- the board, and a USB cable that carries data
- about 15 minutes

**Tested on hardware:** not yet. The steps have been run with a stand-in for esptool, and checked against esptool 5.7.0's own code.

## Lesson

```bash
./lessons/02-put-it-back/teach.sh --help      # what's covered, modes, keys
./lessons/02-put-it-back/teach.sh --dry-run   # read it all, run nothing
./lessons/02-put-it-back/teach.sh             # step by step
```

## The short version

Once you know the lesson, this is all it does. Plug in with BOOT held, and use your own port name:

```bash
shasum -a 256 -c backup/miner-backup.bin.sha256
.venv/bin/esptool --before no-reset --after no-reset --port /dev/cu.usbserial-XXXX write-flash 0 backup/miner-backup.bin
.venv/bin/esptool --before no-reset --after no-reset --port /dev/cu.usbserial-XXXX verify-flash 0 backup/miner-backup.bin
```

## If something goes wrong

1. **The fingerprint file is missing:** you made the backup before lesson 1 saved one. Run `shasum -a 256 backup/miner-backup.bin` and compare it with the fingerprint you noted then. If they match, save it with `shasum -a 256 backup/miner-backup.bin > backup/miner-backup.bin.sha256`.
2. **The fingerprint says FAILED:** the backup has changed since you checked it. Don't write it to the board. Look for another copy.
3. **"Failed to connect":** unplug, hold BOOT, plug in again and retry the step.
4. **The write stops partway:** the board isn't broken. Unplug, hold BOOT, plug in and write it again from the start.
5. **"will not fit in ... bytes of flash":** this board has less memory than the one you backed up. Check it's the right board.
6. **"Secure Boot" or "flash encryption" in an error:** the board is locked, and esptool has stopped to protect it. Don't add `--force`. Paste the message into the project instead.
7. **It worked, but the screen stays blank:** unplug it, then plug it in without touching BOOT.
