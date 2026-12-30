"""Copy the files out of a LittleFS partition.

Usage: python 04_files.py PARTITION FOLDER
"""
import os
import re
import sys

from littlefs import LittleFS
from littlefs.errors import LittleFSError

BLOCK = 4096


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    with open(sys.argv[1], "rb") as f:
        data = f.read()
    folder = sys.argv[2]

    fs = LittleFS(block_size=BLOCK, block_count=len(data) // BLOCK, mount=False)
    fs.context.buffer = bytearray(data)
    try:
        fs.mount()
    except LittleFSError:
        sys.exit("This isn't a LittleFS partition, or it's empty. It may be SPIFFS or FAT.")

    os.makedirs(folder, exist_ok=True)
    count = 0
    for place, _, names in fs.walk("/"):
        for name in names:
            inside = f"{place.rstrip('/')}/{name}"
            with fs.open(inside, "rb") as f:
                content = f.read()
            # Flatten the path, so a sneaky name can't write anywhere else.
            count += 1
            safe = f"{count:03d}-" + re.sub(r"[^A-Za-z0-9._-]", "_", inside.strip("/"))[-80:]
            with open(os.path.join(folder, safe), "wb") as f:
                f.write(content)
            print(f"{len(content):>8} bytes  {ascii(inside)}  ->  {safe}")
    print(f"\n{count} files copied to {folder}")


if __name__ == "__main__":
    main()
