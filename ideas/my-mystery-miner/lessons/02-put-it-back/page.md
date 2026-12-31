<!-- What the web page adds after the steps in teach.sh. Everything else on the page comes from
     teach.sh, README.md and the lesson's scripts. After a change: ./do-nothing/do-nothing pages -->

## Your win

You can put the board back exactly as it arrived, and prove that it matches.

## Check yourself

### The cable comes loose halfway through the write. What now?

- [ ] Buy a new board, it's broken
- [ ] Unplug it, then start the software
- [x] Hold BOOT, then write it again

Why: the bootloader is built into the chip and can't be overwritten, so you can always start again.

### When should you check that the board matches the backup?

- [x] Before its software first starts
- [ ] After its first full day
- [ ] After joining your home Wi-Fi

Why: the software may save new settings as it runs, and then the two would differ.

## Read next

[esptool's basic commands](https://docs.espressif.com/projects/esptool/en/latest/esp32/esptool/basic-commands.html). Read "Write Binary Data to Flash" first.

## Stuck, or curious?

Ask your coding agent: "What does verify-flash compare, and where is the fingerprint worked out?"
