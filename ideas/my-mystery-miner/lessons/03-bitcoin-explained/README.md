# Bitcoin, explained simply

What bitcoin is and what your little miner is trying to do, told as a story about a shared notebook, with four small things to try.

**Work in:** the `my-mystery-miner` folder. Type every command there, so that backups stay where git ignores them.

**You need:**

- a Mac with Python 3
- about 15 minutes

You don't need the board, the other lessons, an account or any bitcoin.

## Lesson

```bash
./lessons/03-bitcoin-explained/teach.sh --help      # what's covered, modes, keys
./lessons/03-bitcoin-explained/teach.sh --dry-run   # read it all, run nothing
./lessons/03-bitcoin-explained/teach.sh             # step by step
```

## Scripts

| Script | What it does | New idea |
|---|---|---|
| [`01_chain.py`](01_chain.py) | Makes a three-page notebook, then cheats | Fingerprints join the pages, so changes show |
| [`02_mine.py`](02_mine.py) | Guesses numbers until a fingerprint starts with zeros | Winning is slow, checking is instant |
| [`03_odds.py`](03_odds.py) | Works out how long a small miner needs to win | Your board is a lottery ticket |

Try another speed with `python3 lessons/03-bitcoin-explained/03_odds.py 1000000000000`, which is a million million guesses a second.

## The story and the real thing

| In the story | Its real name | What the story leaves out |
|---|---|---|
| Notebook | Blockchain | |
| Page | Block | Holds thousands of payments, not one |
| Stars | Bitcoin | Can be split into 100 million parts, called satoshis |
| Letterbox | Address | Wallets normally use a new one for each payment |
| Key | Private key | Signs a payment, and is never sent anywhere |
| Fingerprint | Hash | Bitcoin runs SHA-256 twice |
| Enough zeros | Target, or difficulty | The hash must be below a number, not only start with zeros |
| Prize | Block reward | Most miners join a pool and share prizes |

## Where the facts come from

- [How does Bitcoin work?](https://bitcoin.org/en/how-it-works) for the notebook, keys and mining
- [Blockstream's mining glossary](https://help.blockstream.com/education/glossary/mining) for the prize, halving and 10-minute pages
- [Difficulty on 27 December 2026](https://www.altcoinbuzz.io/bitcoin-difficulty-falls-5-94-as-miner-fees-stay-under-1), used in `03_odds.py`. It changes about every two weeks, so the exact answer will date but the point won't.
- [NMMiner's list](https://github.com/NMminer1024/NMMiner) for the board's speed: about 1 million guesses a second. That's the software maker's figure. We haven't measured this board.

## If something goes wrong

1. **"python3: command not found":** do the Python step of [lesson 1](../01-look-inside/README.md).
2. **Mining takes too long:** press Ctrl+C. The lesson carries on.
