"""A tiny shared notebook. Each page holds the fingerprint of the page before."""
import hashlib


def fingerprint(page):
    words = f"{page['before']} {page['says']}"
    return hashlib.sha256(words.encode()).hexdigest()


def check(notebook):
    for number, page in enumerate(notebook, start=1):
        if number == 1:
            result = "first page"
        elif page["before"] == fingerprint(notebook[number - 2]):
            result = "matches the page before"
        else:
            result = "DOES NOT MATCH the page before. Someone cheated!"
        print(f"  Page {number}: {page['says']:<22} {result}")


notebook = []
before = "start"
for says in ["Ana gives Ben 2 stars", "Ben gives Cal 1 star", "Cal gives Ana 1 star"]:
    page = {"before": before, "says": says}
    notebook.append(page)
    before = fingerprint(page)

print("The honest notebook")
check(notebook)

print("\nBen changes page 1")
notebook[0]["says"] = "Ana gives Ben 9 stars"
check(notebook)
