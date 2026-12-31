"""How long would a small miner take to win one page of the real game?

Usage: python3 03_odds.py [guesses a second]
"""
import sys

# How hard the game was on 27 December 2026. It changes about every two weeks.
# To update it, search for "bitcoin difficulty" and change this number.
DIFFICULTY = 126.67e12
GUESSES_TO_WIN = DIFFICULTY * 2**32     # on average
YEAR = 365.25 * 24 * 60 * 60

try:
    speed = float(sys.argv[1]) if len(sys.argv) > 1 else 1_000_000
    if not 0 < speed < 1e30:
        raise ValueError
except ValueError:
    sys.exit("Give the guesses a second as a number, such as 1000000")

def rounded(number):
    """Keep three figures, because the rest would only look exact."""
    return f"{float(f'{number:.3g}'):,.0f}"


years = GUESSES_TO_WIN / speed / YEAR
everyone = GUESSES_TO_WIN / 600         # the whole world wins every 10 minutes

print(f"Your miner:        {rounded(speed)} guesses a second")
print(f"Everyone together: {rounded(everyone)} guesses a second")
print(f"\nOn average, your miner would win once every {rounded(years)} years.")
print("The universe is about 13,800,000,000 years old.")
print(f"\nChance of winning in the next year: about 1 in {rounded(max(years, 1))}")
