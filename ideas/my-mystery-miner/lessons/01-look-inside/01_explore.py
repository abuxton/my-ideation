"""Explore an ESP32 flash backup. It only reads the file; it runs nothing in it.

Usage: python 01_explore.py backup/miner-backup.bin
"""
import hashlib
import re
import struct
import sys

TABLE = 0x8000          # where ESP32 partition tables normally live
APP_DESC = 0x20         # an app describes itself this far into its partition
APP_MAGIC = 0xABCD5432
SHOW = 40               # most results to print for each kind of text

KINDS = {(1, 0): "ota", (1, 1): "phy", (1, 2): "nvs", (1, 3): "coredump",
         (1, 4): "nvs_keys", (1, 0x81): "fat", (1, 0x82): "spiffs",
         (1, 0x83): "littlefs", (0, 0): "app", (0, 0x20): "app (test)"}

BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"

PATTERNS = {
    "Links and mining servers": rb"(?:https?|wss?|mqtts?|stratum\+\w+)://[\x21-\x7e]+",
    "Servers with a port": rb"(?<![\w.-])(?:[A-Za-z0-9-]{1,63}\.){1,8}[A-Za-z]{2,24}:\d{2,5}(?!\d)",
    "Names with 'pool', 'miner' or 'stratum'":
        rb"[\w.-]{0,40}(?:pool|miner|stratum)[\w.-]{0,40}",
    "Possible bitcoin addresses":
        rb"(?<![A-Za-z0-9])(?:bc1[02-9ac-hj-np-z]{11,71}|[13][1-9A-HJ-NP-Za-km-z]{25,34})(?![A-Za-z0-9])",
}


def text(raw):
    """Readable text up to the first zero byte, with anything odd replaced."""
    raw = raw.split(b"\0")[0]
    return "".join(chr(b) if 32 <= b < 127 else "?" for b in raw)


def partitions(flash):
    """Read the partition table: 32 bytes for each entry."""
    found = []
    for at in range(TABLE, TABLE + 0xC00, 32):
        entry = flash[at:at + 32]
        if entry[:2] != b"\xaa\x50":
            break
        _, kind, sub, start, size, name, _ = struct.unpack("<HBBII16sI", entry)
        if kind == 0 and 0x10 <= sub <= 0x1F:
            label = f"app (ota_{sub - 0x10})"
        else:
            label = KINDS.get((kind, sub), f"type {kind:#x}/{sub:#x}")
        found.append((text(name), kind, label, start, size))
    return found


def is_address(found):
    """Old-style bitcoin addresses end in a checksum, which rules out look-alikes."""
    if found.startswith("bc1"):
        return True
    number = 0
    for letter in found:
        number = number * 58 + BASE58.index(letter)
    if number >= 1 << 200:
        return False
    raw = number.to_bytes(25, "big")
    check = hashlib.sha256(hashlib.sha256(raw[:21]).digest()).digest()[:4]
    return raw[0] in (0, 5) and raw[21:] == check


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    try:
        with open(sys.argv[1], "rb") as f:
            flash = f.read()
    except OSError as error:
        sys.exit(f"Can't read the backup: {error}")

    print(f"File:   {sys.argv[1]}")
    print(f"Size:   {len(flash) / 1024 / 1024:g} MB")
    print(f"SHA256: {hashlib.sha256(flash).hexdigest()}")

    parts = partitions(flash)
    print("\nPartitions")
    if not parts:
        print("  None found at 0x8000. The flash may be encrypted or blank, or")
        print("  laid out differently.")
    for name, _, label, start, size in parts:
        print(f"  {name:<16} {label:<12} at {start:#08x}  {size // 1024:>5} KB")

    print("\nApps")
    apps = 0
    for name, kind, _, start, _ in parts:
        info = flash[start + APP_DESC:start + APP_DESC + 144]
        if kind != 0 or len(info) < 144:
            continue
        apps += 1
        if struct.unpack_from("<I", info)[0] != APP_MAGIC:
            print(f"  {name}: empty, or doesn't describe itself")
            continue
        print(f"  {name}: {text(info[48:80])}, version {text(info[16:48])}")
        print(f"    built {text(info[96:112])} {text(info[80:96])}, ESP-IDF {text(info[112:144])}")
    if not apps:
        print("  None found")

    for title, pattern in PATTERNS.items():
        hits = {}
        for match in re.finditer(pattern, flash, re.IGNORECASE if "pool" in title else 0):
            hits.setdefault(match.group().decode("ascii"), match.start())
        if "bitcoin" in title:
            hits = {hit: at for hit, at in hits.items() if is_address(hit)}
        print(f"\n{title}: {len(hits)}")
        for hit, at in list(hits.items())[:SHOW]:
            where = next((p[0] for p in parts if p[3] <= at < p[3] + p[4]), "?")
            print(f"  {at:#08x} [{where}] {hit[:120]}")
        if len(hits) > SHOW:
            print(f"  ...and {len(hits) - SHOW} more")


if __name__ == "__main__":
    main()
