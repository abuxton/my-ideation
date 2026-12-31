# Hardware and RFID notes (research, 2026-12-30)

Facts checked against public CYD sources and Flipper documentation, so the idea
doesn't commit to anything wrong about the board or the card.

## Powering the Cheap Yellow Display

The headline, and it corrects a common assumption: the board is **not a battery
board**. Two things are true of the standard ESP32-2432S028R:

1. **No onboard charging circuit.** You cannot charge a lithium cell through the
   board's USB port. SolderHub puts it plainly: *"There is no battery charger and
   no PSRAM on the standard board,"* and *"Can I run the CYD from a battery? Not
   directly. It has no charger."*
2. **It runs on 5 V.** Power comes in over USB (micro-USB, or USB-C on v3 boards)
   or the `VIN` pin, and dual AMS1117 LDO regulators drop that to 3.3 V. A bare
   3.7 V LiPo sits *below* the 5 V those regulators want, so wiring a cell
   straight to `VIN` doesn't cleanly power the board.

### Connectors — and why a LiPo plug won't just fit

The board's small white connectors are **1.25 mm pitch** (Molex PicoBlade, sold
as "JST 1.25" / "MX1.25") — **not** the 2.0 mm JST-PH that nearly every hobby
LiPo ships with. Multiple pinout references agree the standard board has **no
dedicated battery connector**; the 1.25 mm headers are for other things:

| Connector | Pitch / pins | Purpose |
| --- | --- | --- |
| P1 | 1.25 mm, 4-pin | Serial + power: `VIN`, `IO1` (TX), `IO3` (RX), `GND` |
| P3 | 1.25 mm, 4-pin | GPIO (ground only, no VIN/3.3 V) |
| P4 / audio | 1.25 mm, 2-pin | Speaker output |
| CN1 | 1.25 mm, 4-pin | GPIO / I²C (`GND`, `IO22`, `IO27`, `3.3 V`) |

So the only power-in pin is `VIN` on P1, and the deep-dive pinout warns to *"feed
VIN a clean 5 V supply, and never 12 V … VIN is 5 V, not 7 V–12 V."* Board
revisions do vary, so **confirm the exact connector and polarity on your own
board before wiring anything** — reverse polarity or over-voltage can destroy it.

### Recommended power options

1. **USB power bank → board's USB port.** No soldering, no polarity risk, gives
   the regulated 5 V the board expects. Simplest and safest. Downside: the lit
   screen draws a fair bit, so run time is modest and the pack adds bulk.
2. **LiPo + combined charge-and-boost module → 5 V in.** A small module that
   charges the cell over its own USB and boosts the 3.7 V up to a steady 5 V,
   fed into the board's USB or `VIN`/`GND` on P1. This supplies both the charging
   and the 5 V the board lacks. More wiring; get the connector and polarity right.

Avoid: a bare 3.7 V LiPo straight onto `VIN`. Wrong voltage, and the cell's
JST-PH plug doesn't match the board's 1.25 mm headers or guarantee polarity.

## RFID: can the Flipper actually deliver your badge?

The Flipper Zero can read a card, store it, and emulate it back to a reader — but
only for card types that aren't cryptographically locked. This is the whole
question for a work badge, and it's decided by the card, not by any cleverness on
the device:

| Card family | Typical freq | Flipper read + re-present? |
| --- | --- | --- |
| Low-frequency (EM4100, HID Prox) | 125 kHz | Often yes |
| MIFARE Classic | 13.56 MHz | Often yes (known key weaknesses) |
| MIFARE DESFire | 13.56 MHz | No — cryptographically protected |
| HID iCLASS (SE / Seos) | 13.56 MHz | No — protected |
| SEOS | 13.56 MHz | No — protected |

Modern corporate access cards are deliberately in the bottom three rows. If
yours is one of them, the "present it at the reader" idea stops there, and no
ESP32 or Flipper setup changes that — being unclonable is the point of them.

### First step once you have the card

Don't plan the build around re-presenting the card until you know it can be. With
the physical card in hand:

1. Read it with the Flipper (NFC app for 13.56 MHz, 125 kHz RFID app for
   low-frequency) and note the type it reports.
2. If it's a protected type, the visual-badge half still works fine — it's just
   showing a picture — but the Flipper can't hand the credential to a door reader.

## Why not an "ESP32 with onboard NFC" board

Dropped on purpose. Boards like the HermitX ESP32-S3 NFC or M5Stack RFID units
carry a PN532, which can emulate a card — but within the *same* card-type limits
above, and adam already owns a Flipper Zero that does the job more cleanly. Adding
a second RFID board buys nothing.

## Sources

- [SolderHub — CYD setup and pinout](https://solderhub.com/en/articles/cheap-yellow-display-esp32-cyd-setup-pinout) (no charger; run from a power bank or a lithium cell with a boost module to 5 V)
- [DeepBlueEmbedded — ESP32-2432S028R pinout/schematic](https://deepbluembedded.com/esp32-2432s028r-cheap-yellow-display-pinout-datasheet-schematic/) (5 V input only; P1 `VIN`/TX/RX/`GND`, 1.25 mm; "the CYD isn't a battery board")
- [Mischianti — CYD high-res pinout and specs](https://mischianti.org/esp32-2432s028-cheap-yellow-display-high-resolution-pinout-datasheet-schema-and-specs/) (5 V via USB, dual AMS1117 LDOs)
- [Kafkar — CYD connectors and pinout](https://kafkar.com/projects/smart-home/understanding-connectors-and-pinout-cheap-yellow-display-boardcyd-esp32-2432s028r/) (connector list; no dedicated battery connector; 5 V operating)
- [witnessmenow/ESP32-Cheap-Yellow-Display — "Rechargeable battery situation" discussion](https://github.com/witnessmenow/ESP32-Cheap-Yellow-Display/discussions/87) (community thread on battery use; not re-read here due to a fetch rate limit)
