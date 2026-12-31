<!-- What the web page adds after the steps in teach.sh. Everything else on the page comes from
     teach.sh, README.md and the lesson's scripts. After a change: ./do-nothing/do-nothing pages -->

## Your win

You can identify an unknown board and copy its software without ever starting it.

## Check yourself

### What does holding BOOT do as you plug the board in?

- [ ] It wipes the seller's software
- [x] It stops the software starting
- [ ] It speeds up the backup

Why: the chip waits in its built-in bootloader instead, so the miner and its hotspot stay off.

### Why can't reading the backup start the miner?

- [x] It's only data until run
- [ ] It's protected by a password
- [ ] It's missing its Wi-Fi settings

Why: a program does nothing until something runs it, and your Mac only reads the file.

### Why does git ignore the backup?

- [ ] It changes every single day
- [ ] It can only be read
- [x] It can hold private details

Why: a backup can hold Wi-Fi passwords and wallet addresses, and this repo is public.

## Read next

[Boot Mode Selection](https://docs.espressif.com/projects/esptool/en/latest/esp32/advanced-topics/boot-mode-selection.html), from the makers of the chip. Read "Manual Bootloader" first: it's what your finger does on BOOT.

## Stuck, or curious?

Ask your coding agent: "How does an ESP32 decide whether to start its software or wait?"
