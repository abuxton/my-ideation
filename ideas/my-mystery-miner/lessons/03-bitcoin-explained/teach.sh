#!/usr/bin/env bash
# Bitcoin, explained simply
#   ./lessons/03-bitcoin-explained/teach.sh --help      what's covered, modes, keys
#   ./lessons/03-bitcoin-explained/teach.sh --dry-run   read the whole lesson, run nothing
#   ./lessons/03-bitcoin-explained/teach.sh             do it, step by step
LESSON="$(cd "$(dirname "$0")" && pwd)"
cd "$LESSON" || exit 1
until [ -f do-nothing/do-nothing.sh ] || [ "$PWD" = / ]; do cd ..; done
TOOL="$PWD/do-nothing/do-nothing.sh"
# Run from this idea's folder, so backup/ and the rest stay where git ignores them.
cd "$LESSON/../.." || exit 1
. "$TOOL" || exit 1

DN_TITLE="Bitcoin, explained simply"
DN_DESC="What bitcoin is, as if you were five, with small things to try on your Mac. You will:
- make fingerprints of words
- catch someone cheating in a shared notebook
- mine a pretend page yourself
- see what chance your little miner really has
You don't need the board, an account or any bitcoin. Nothing here goes online
except the last link, if you open it."

dn_steps() {
  # ── Part 1: the notebook ───────────────────────────────────────────
  explain "A notebook that everyone shares" \
"Imagine a class where nobody uses coins. Instead there's a notebook, and it says things like 'Ana gives Ben 2 stars'. To know how many stars Ben has, you read the notebook and add up.

Bitcoin is that notebook. There are no coins anywhere, not even computer ones. There's only the list of who gave what to whom."

  explain "Nobody is in charge of it" \
"With normal money, a bank keeps the notebook and you trust the bank. With bitcoin, thousands of computers around the world each keep a full copy, and they all check every new line. If one person changes their own copy, it doesn't match the others, so everyone ignores it."

  explain "Your letterbox and your key" \
"Think of a letterbox in the street:
- the address is on the front. Anyone can post stars in
- the key opens it. Only the key can take stars out
A bitcoin address is the front of the box. The secret key is a huge number, and a wallet is an app that looks after it. The recovery phrase, often 12 or 24 words, can make all your keys again.

So anyone who has those words can take everything, and no bank can undo it. That's why you never type a recovery phrase into a gadget or website you don't trust."

  # ── Part 2: fingerprints ───────────────────────────────────────────
  explain "Everything can have a fingerprint" \
"Your fingerprint is small, but it points to you. Computers can make a fingerprint of any words or file. It's called a hash, and bitcoin uses a kind called SHA-256. Three rules make it useful:
- the same words always give the same fingerprint
- a tiny change gives a completely different one
- you can't work backwards from the fingerprint to the words"

  cmd "Make a fingerprint of a word" \
"This takes the fingerprint of 'hello'. You should see 64 letters and numbers starting 2cf24dba. Everyone in the world who tries it gets the same ones." \
"printf 'hello' | shasum -a 256"

  cmd "Change one letter" \
"Now it's 'hallo'. Only one letter changed, but the whole fingerprint should look different. You can't guess what it will be. You have to try it and see." \
"printf 'hallo' | shasum -a 256"

  # ── Part 3: the chain ──────────────────────────────────────────────
  explain "Pages joined in a chain" \
"The notebook has pages, called blocks. At the top of each page is the fingerprint of the page before it. That joins the pages in order, like links in a chain, so the whole notebook is called the blockchain."

  cmd "Catch a cheat" \
"The script prints itself, then makes a notebook with three pages. Then Ben cheats and changes page 1. You should see page 2 stop matching, which gives Ben away." \
"$(show_and_run "python3" 01_chain.py)"

  # ── Part 4: mining ─────────────────────────────────────────────────
  explain "Mining is a guessing game" \
"Who gets to add the next page? Whoever wins a guessing game:
1. Take the new page and add any number to the bottom.
2. Make its fingerprint.
3. Does it start with enough zeros? You win, and you add the page.
4. If not, change the number and try again.
There's no clever way to do it. You just guess, very fast. Winning is hard, but checking a winner takes one try, so nobody can pretend."

  cmd "Mine a page yourself" \
"Your Mac plays the game with 1 zero, then 2, and up to 5. It mines ten pages each time, because luck varies. Watch the average: each extra zero needs roughly 16 times more guesses. It should finish in under a minute, and it only pretends, so there's no bitcoin to win." \
"$(show_and_run "python3" 02_mine.py)"

  explain "Why make it hard on purpose?" \
"Because it makes cheating expensive. To change an old page, Ben would have to win the game again for that page and every page after it, faster than everyone else in the world put together.

The game adjusts itself. If more players join, it gets harder, so a new page still arrives about every 10 minutes. The cost is a lot of electricity, which is one of the main arguments against bitcoin."

  explain "Why anyone bothers" \
"The winner gets a prize: some brand new bitcoin, plus small fees from the people on that page. That's the only way new bitcoin is made.

The prize started at 50 and halves about every four years. Since April 2024 it has been 3.125 for each page. It keeps shrinking, so there will never be more than 21 million bitcoin."

  # ── Part 5: your gadget ────────────────────────────────────────────
  cmd "What chance does your miner have?" \
"Sellers say boards like yours make about 1 million guesses a second. That sounds like a lot. The script works out how long it would take, on average, to win one page." \
"$(show_and_run "python3" 03_odds.py)"

  explain "So what is your gadget for?" \
"If it runs what the seller says, it's a lottery ticket with a screen. It really plays the game, but the big players use warehouses full of machines built only for this game. A win isn't impossible, only so unlikely that you shouldn't expect one.

If it did win, the prize would go to whichever address is saved inside it. That's why lesson 1 looks for bitcoin addresses in the backup: we want to know whose letterbox it is."

  explain "Things to be careful about" \
"- Payments can't be undone. If you send to the wrong address, it's gone.
- It isn't secret. Anyone can read the whole notebook. It shows addresses instead of names, but people can often be worked out.
- The price jumps up and down a lot.
- Anyone who promises to double your bitcoin, or asks for your recovery phrase, is stealing.
This lesson explains how it works. It isn't advice to buy any."

  explain "Recap" \
"You can now explain bitcoin to someone else:
- it's a shared notebook with no one in charge
- an address is a letterbox, and the secret key opens it
- fingerprints join the pages, so cheating shows
- miners guess numbers to add a page and win a prize
- your board is a very unlucky lottery ticket
If one of those feels fuzzy, start again at its step with --from."

  guide "https://bitcoin.org/en/how-it-works" "Read a little more" \
"This is the grown-up version, on one page. You'll recognise the words now: block chain, transactions, private keys and mining."
}

dn_main "$@"
