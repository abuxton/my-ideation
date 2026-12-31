"""Compare a backup with the maker's own files, to see if the seller changed them.

Usage: python 02_compare.py BACKUP FOLDER...      compare, one folder for each screen
       python 02_compare.py --layout FOLDER       only check the files fit together
"""
import os
import struct
import sys

# Where each file goes in the flash. The --layout check makes sure they agree
# with the maker's own partition table.
FILES = [("bootloader", 0x1000), ("partitions", 0x8000), ("boot_app0", 0xE000),
         ("firmware", 0x10000), ("littlefs", 0x390000)]


def load(folder):
    files = {}
    for name, _ in FILES:
        with open(os.path.join(folder, f"{name}.bin"), "rb") as f:
            files[name] = f.read()
    return files


def layout_problems(files):
    """Check every file lands exactly where the partition table expects it."""
    table = {}
    for at in range(0, len(files["partitions"]) - 31, 32):
        entry = files["partitions"][at:at + 32]
        if entry[:2] != b"\xaa\x50":
            break
        kind, sub, start, size = struct.unpack_from("<BBII", entry, 2)
        table[start] = (kind, sub, size)
    wanted = {"boot_app0": (1, {0}), "firmware": (0, set(range(0x20))),
              "littlefs": (1, {0x82, 0x83})}
    problems = [] if table else ["the partition table can't be read"]
    for name, where in FILES:
        if name not in wanted or not table:
            continue
        kind, sub, size = table.get(where, (None, None, 0))
        if kind != wanted[name][0] or sub not in wanted[name][1]:
            problems.append(f"{name} doesn't belong at {where:#x}")
        elif len(files[name]) > size:
            problems.append(f"{name} is too big for its place")
    if len(files["bootloader"]) > 0x7000:
        problems.append("bootloader is too big for its place")
    return problems


def compare(flash, folder):
    files = load(folder)
    print(f"\n{folder}")
    same = False
    for name, where in FILES:
        official = files[name]
        ours = flash[where:where + len(official)]
        different = sum(a != b for a, b in zip(ours, official)) + len(official) - len(ours)
        if name == "firmware":
            same = different == 0
        result = "identical" if not different else f"{different:,} of {len(official):,} bytes differ"
        print(f"  {name:<11} {result}")
    return same


def main():
    args = sys.argv[1:]
    if len(args) == 2 and args[0] == "--layout":
        problems = layout_problems(load(args[1]))
        if problems:
            sys.exit("Don't install these files: " + "; ".join(problems))
        print("The files fit together.")
        return
    if len(args) < 2 or args[0].startswith("-"):
        sys.exit(__doc__)

    with open(args[0], "rb") as f:
        flash = f.read()
    matches = [folder for folder in args[1:] if compare(flash, folder)]
    print()
    if matches:
        print(f"MATCH: the program in the backup is the maker's own, from {matches[0]}.")
        print("Check its bootloader line above too. It should be identical, or nearly.")
        print(f"Your screen type is: {os.path.basename(matches[0].rstrip('/'))}")
    else:
        print("NO MATCH: the program in the backup isn't either of these files.")
        print("It could be another build, or it could have been changed.")


if __name__ == "__main__":
    try:
        main()
    except OSError as error:
        sys.exit(f"Can't read a file: {error}")
