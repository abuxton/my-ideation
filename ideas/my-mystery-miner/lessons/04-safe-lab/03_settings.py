"""List the settings saved in an ESP32's nvs partition. Passwords are hidden.

Usage: python 03_settings.py FILE [--show-passwords]
"""
import re
import struct
import sys

PAGE = 4096
NUMBERS = {0x01: "<B", 0x11: "<b", 0x02: "<H", 0x12: "<h",
           0x04: "<I", 0x14: "<i", 0x08: "<Q", 0x18: "<q"}
TEXT, OLD_BLOB, BLOB = 0x21, 0x41, 0x42
SECRET = re.compile(r"pass|pwd|pswd|psk|pmk|apsw|apinfo|secret|key|token|licen", re.IGNORECASE)


def readable(raw):
    return "".join(chr(b) if 32 <= b < 127 else "." for b in raw)


def entries(data):
    """Yield (namespace number, key, type, value) for each live setting."""
    for page in range(0, len(data) - PAGE + 1, PAGE):
        if data[page:page + 4] == b"\xff\xff\xff\xff":
            continue        # this page has never been used
        states = data[page + 32:page + 64]
        slot = 0
        while slot < 126:
            at = page + 64 + slot * 32
            state = states[slot // 4] >> (slot % 4 * 2) & 3
            space, kind, span = data[at], data[at + 1], data[at + 2]
            if state != 2:  # 2 means written; anything else is empty or erased
                slot += 1
                continue
            key = readable(data[at + 8:at + 24].split(b"\0")[0])
            if kind in NUMBERS:
                yield space, key, kind, struct.unpack_from(NUMBERS[kind], data, at + 24)[0]
            elif kind in (TEXT, OLD_BLOB, BLOB):
                size = struct.unpack_from("<H", data, at + 24)[0]
                end = min(at + 32 + size, page + PAGE)
                yield space, key, kind, data[at + 32:end]
            slot += max(span, 1)


def main():
    args = [a for a in sys.argv[1:] if a != "--show-passwords"]
    if len(args) != 1:
        sys.exit(__doc__)
    show = "--show-passwords" in sys.argv
    with open(args[0], "rb") as f:
        found = list(entries(f.read()))

    # Namespace 0 holds the names of the others.
    names = {value: key for space, key, kind, value in found if space == 0 and kind == 0x01}
    settings = [item for item in found if item[0] != 0]
    for space, key, kind, value in settings:
        if kind in NUMBERS:
            text = str(value)
        elif SECRET.search(key) and not show:
            text = f"(hidden, {len(value)} bytes)" if value.strip(b"\0") else "(blank)"
        elif kind == TEXT:
            text = readable(value.rstrip(b"\0")) or "(blank)"
        else:
            text = f"{len(value)} bytes: {readable(value[:48])}"
        print(f"{names.get(space, space)} / {key} = {text}")
    print(f"\n{len(settings)} settings. Only names that look secret are hidden, so check before sharing.")


if __name__ == "__main__":
    main()
