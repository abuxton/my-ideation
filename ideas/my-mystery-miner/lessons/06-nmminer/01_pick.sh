#!/usr/bin/env bash
# Copy out the maker's files for this board. It comes with one of two screens,
# so there are two sets. Run it from the my-mystery-miner folder.
set -eu

from=firmware/nmminer-unpacked
for screen in st7789 ili9341; do
  found="$(find "$from" -type d -name "esp32-2432s028*-$screen")"
  [ -n "$found" ] && [ "$(printf '%s\n' "$found" | wc -l)" -eq 1 ] \
    || { echo "Expected one folder for $screen in $from, but found: ${found:-none}" >&2; exit 1; }
  mkdir -p "firmware/nmminer/$screen"
  for file in bootloader partitions boot_app0 firmware littlefs; do
    cp "$found/$file.bin" "firmware/nmminer/$screen/"
  done
  echo "Ready: firmware/nmminer/$screen"
done
