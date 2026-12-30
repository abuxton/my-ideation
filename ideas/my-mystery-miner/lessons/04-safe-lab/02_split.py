"""Cut a flash backup into its partitions, one file for each.

Usage: python 02_split.py BACKUP FOLDER
"""
import os
import re
import struct
import sys

TABLE = 0x8000


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    with open(sys.argv[1], "rb") as f:
        flash = f.read()
    folder = sys.argv[2]
    os.makedirs(folder, exist_ok=True)

    parts = [("bootloader", 0x1000, TABLE - 0x1000)]
    for at in range(TABLE, TABLE + 0xC00, 32):
        entry = flash[at:at + 32]
        if entry[:2] != b"\xaa\x50":
            break
        start, size = struct.unpack_from("<II", entry, 4)
        # The names come from the backup, so don't trust them as file names.
        name = entry[12:28].split(b"\0")[0].decode("ascii", "replace")
        parts.append((re.sub(r"[^A-Za-z0-9_-]", "_", name) or "unnamed", start, size))
    if len(parts) == 1:
        sys.exit("No partition table at 0x8000. The flash may be encrypted or blank.")

    for name, start, size in parts:
        data = flash[start:start + size]
        path = os.path.join(folder, f"{start:06x}-{name}.bin")
        with open(path, "wb") as f:
            f.write(data)
        used = len(data) - data.count(0xFF)
        note = "  (empty)" if not used else ""
        note += "  (cut short: the backup ends first)" if len(data) < size else ""
        print(f"{path}  {len(data) // 1024} KB{note}")


if __name__ == "__main__":
    main()
