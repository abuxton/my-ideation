# my-staff-badge 🪪

Reuse the Cheap Yellow Display (the ESP32-2432S028 from
[my-mystery-miner](../my-mystery-miner/)) as a **visual** staff badge: a little
screen you clip on or carry that shows your photo, name and a scannable code.
The RFID side — reading your work card and presenting it at a reader — is a
separate job, handled by a Flipper Zero, not by this board.

Two things to be clear about up front:

- **The display board does no RFID.** It has no card radio. It is a screen. It
  can show a QR code or barcode that a camera scanner reads, but it cannot talk
  to an RFID/NFC door reader.
- **This is your own staff card.** Worth checking your employer's policy before
  copying it — many forbid duplicating the badge even for the person it belongs
  to. And you don't have the physical card yet, so none of the RFID half can be
  tested until you do.

## The two halves

| | Visual badge | RFID badge |
| --- | --- | --- |
| Does what | Shows photo, name, QR/barcode on a screen | Reads your card, stores it, re-presents it at a reader |
| Hardware | Cheap Yellow Display (the board you have) | Flipper Zero (you have one) |
| Works on | Any card — it's just showing a picture | **Only some cards** (see below) |
| Status | Buildable now, no card needed | Blocked until you have the card |

## Visual badge (the Yellow Display)

The screen shows what a human or a camera-based scanner needs to see:

- Your photo and name, laid out like the printed badge.
- A QR code or Code-128 barcode, if your workplace scanners read one off a
  screen. (Phone boarding passes work this way; many turnstiles don't — worth a
  test.)
- Maybe a tap on the touchscreen to switch between "photo" and "big QR" views.

It stores one badge's worth of data locally and does nothing on a network. No
RFID, no cloning, no radio of any kind.

## RFID badge (the Flipper Zero)

The Flipper reads a card, saves it, and can emulate it back to a reader. Whether
that works on **your** card depends entirely on the card type, and most modern
work badges are built specifically so it can't:

- **Older MIFARE Classic / low-frequency (125 kHz) cards** — often readable and
  re-presentable.
- **Modern MIFARE DESFire, HID iCLASS, SEOS** — cryptographically protected.
  The Flipper can see that a card is there, but the secret handshake means it
  can't read or emulate the credential. No ESP32 or Flipper setup gets around
  this; that's the point of them.

So the first real step, once the card is in hand, is just to identify its type.
That tells you whether the "present it at the reader" half is even possible
before any effort goes into it. See
[docs/hardware-and-rfid.md](docs/hardware-and-rfid.md).

## Powering it (battery)

You asked for a battery so the badge runs off a cable. The important catch,
confirmed against the board sources: **the Cheap Yellow Display has no charging
circuit and expects 5 V**, so you can't just solder a 3.7 V lithium cell to it.
The simple, safe routes:

- **A small USB power bank** into the board's USB port. No soldering, no
  polarity risk, gives the board the regulated 5 V it wants. Simplest by far.
- **A LiPo cell with a combined charge-and-boost module** (charges the cell over
  its own USB, outputs a steady 5 V) feeding the board's 5 V input. This adds the
  charging the board itself lacks.

Do **not** connect a bare 3.7 V LiPo straight to the board — the voltage is too
low for its regulators, and the cell's usual JST-PH plug doesn't match the
board's 1.25 mm connectors or guarantee the right polarity. Reverse polarity or
the wrong voltage can kill the board. Full details and sources in
[docs/hardware-and-rfid.md](docs/hardware-and-rfid.md).

## Parts list

| Part | For | Notes |
| --- | --- | --- |
| ESP32-2432S028 "Cheap Yellow Display" | The visual badge | The board you already have |
| USB cable (matches the board's port) | Power / flashing | Micro-USB or USB-C depending on board version |
| **Power — pick one:** | | |
| • USB power bank (small, ~2000–5000 mAh) | Running on battery | Simplest; plugs into the board's USB |
| • LiPo cell + charge-and-boost module (5 V out) | Integrated battery | Adds charging; confirm wiring on the real board first |
| Flipper Zero | The RFID half | You already have one |
| Your physical staff card | Reading its type | **Still to be collected** |
| Lanyard / clip / 3D-printed holder | Wearing it | Optional, later |

## Next

- [ ] Decide what the badge screen should actually show (photo + name + QR? just a big QR?) and whether your workplace scanners read a code off a screen.
- [ ] When the card arrives, read its type with the Flipper and record whether it's re-presentable at all.
- [ ] Confirm the exact power connector and polarity on your board before wiring any battery.
- [ ] Check the employer policy on copying the badge.

## Notes

- Sibling ideas on the same board: [my-mystery-miner](../my-mystery-miner/)
  (investigating the board) and [my-yellow-display](../my-yellow-display/)
  (a desk display). This one is the wearable-badge angle.
- Dropped on purpose: the "ESP32 with an onboard NFC reader" option. A Flipper
  Zero does that job far more cleanly and you already own one, so there's no
  reason to add a second RFID board.
- Nothing here is built or tested yet.
