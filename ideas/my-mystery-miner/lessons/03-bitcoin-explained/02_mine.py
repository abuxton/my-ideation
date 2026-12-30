"""Play the mining game: guess numbers until the fingerprint starts with zeros."""
import hashlib
import time

PAGES = 10      # luck varies a lot, so mine a few pages and take the average


def mine(page, zeros):
    """Return how many guesses it took to win, and the winning fingerprint."""
    guess = 0
    while True:
        guess += 1
        found = hashlib.sha256(f"{page}. Guess: {guess}".encode()).hexdigest()
        if found.startswith("0" * zeros):
            return guess, found


total = 0
start = time.time()
for zeros in range(1, 6):
    guesses = 0
    for number in range(PAGES):
        tries, found = mine(f"Game {zeros}, page {number}: Ana gives Ben 2 stars", zeros)
        guesses += tries
    total += guesses
    print(f"zeros: {zeros}   average guesses: {guesses // PAGES:>9,}   a winner: {found[:12]}...",
          flush=True)

speed = total / (time.time() - start)
print(f"\nYour computer made about {speed:,.0f} guesses a second.")
print("The real game needs about 19 zeros.")
