# Set up NMMiner with your eyes open

NMMiner is the software the board came with. Find out whether the seller's copy is the maker's own, install the maker's copy if you want to, and set it up with your own address.

**Work in:** the `my-mystery-miner` folder. Type every command there, so that backups stay where git ignores them.

**You need:**

- lesson 1 finished, with the backup and its fingerprint in `backup/`, made while the licence was working
- about 150 MB of free space
- a guest Wi-Fi network with 2.4 GHz
- a public bitcoin address, from [lesson 5's](../05-clean-start/README.md#keep-your-wallet-safe) wallet steps
- the board, and a USB cable that carries data, if you install the maker's copy
- about 45 minutes

**Tested on hardware:** not yet. The steps have been run with stand-ins for the board and the maker's files. The real files haven't been downloaded or unpacked.

## Lesson

```bash
./lessons/06-nmminer/teach.sh --help      # what's covered, modes, keys
./lessons/06-nmminer/teach.sh --dry-run   # read it all, run nothing
./lessons/06-nmminer/teach.sh             # step by step
```

## Scripts

| Script | What it does | New idea |
|---|---|---|
| [`01_pick.sh`](01_pick.sh) | Copies out the maker's files for this board's two possible screens | The same board can need different software |
| [`02_compare.py`](02_compare.py) | Compares the backup with the maker's files, byte by byte | You can check what a seller installed without running it |

## What to know first

- **It replaces the program, not the settings.** The licence may be stored with the settings, so nothing here erases them.
- **It starts with somebody else's wallet address.** The [maker's guide](https://wiki.nmminer.com/docs/getting-started/first-configuration/) calls it a demo wallet. Change it, or you mine for them.
- **Its web page has no password.** [Anyone on the same network](https://github.com/NMminer1024/NMMiner/blob/main/docs/api-reference.md) can see and change its settings.
- **We found no public source code**, so a match with the maker's file shows it's genuine, not that it's harmless.
- **We use 2.0.04, not the newer 2.0.05**, because it's the version on the board, so the two can be compared.

## Restarting: normal or a fault?

| What you see | What it means |
|---|---|
| A setup page counting down from minutes, then a restart | It's waiting for Wi-Fi. It should stop once it's set up |
| A countdown of about 10 seconds that nobody started, then a factory reset, again and again | Probably [this reported fault](https://github.com/NMminer1024/NMMiner/issues/194) with 2.0.04 on two-USB boards. Unplug it, and use [lesson 2](../02-put-it-back/README.md) |

## If something goes wrong

1. **`tar` can't open the file:** run `brew install sevenzip`, then `7zz x firmware/nmminer-v2.0.04.rar -ofirmware/nmminer-unpacked`.
2. **"Expected one folder":** the maker's folders are laid out differently from what we expected. Run `find firmware/nmminer-unpacked -name '*2432s028*'` and paste the result into the project.
3. **"Don't install these files":** they don't fit the board's layout the way we expected. Don't force it. Paste the message into the project.
4. **The screen is white or wrong after installing:** it's the other type. Run the install step again with the other name.
5. **It asks for a licence:** put your backup back with [lesson 2](../02-put-it-back/README.md). It holds the licence, if you made it while that was working.
6. **You activated the licence after making your backup:** move the old one with `mkdir backup/old && mv backup/miner-backup.* backup/old/`, then do [lesson 1](../01-look-inside/README.md) again.
7. **"Failed to connect":** unplug, hold BOOT, plug in again and retry the step.
