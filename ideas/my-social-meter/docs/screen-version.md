# Screen version

The same social battery, shown as a tired little face on a small screen instead of five LEDs.
It sits alongside the LED plan in the [main README](../README.md) and doesn't replace it.

Nothing has been bought or tested. Prices, stock and sizes were read from the shop and
maker pages on 2027-01-01.

![Six faces from cheerful to worn out, on a rectangular and a round badge](screen-states.png)

Open [screen-mockup/index.html](screen-mockup/index.html) in a browser to move the charge,
swap badge shape and tap it awake.

## LEDs or screen?

| | LED version | Screen version |
| --- | --- | --- |
| The joke | Needs explaining | Explains itself |
| Runtime per charge | 1 to 3 days (estimate) | A few hours, see [Battery life](#battery-life) |
| Building it | Solder LEDs, resistors and a switch | No soldering for the 1.8"; a new case back for the 1.75" |
| Size | Watch-face sized | 37.6 x 45.2 x 15 mm, or 51 mm round |
| Firmware | Written, not tried on hardware | Battery rules carry over; sensors and screen are new work |

## Parts list

Pick one board. Both have the screen, microphone, motion sensor and battery charging built in.

### Pick: 1.8" rectangle

The battery fits inside the case it comes in, so it only needs something to hold it on.

| Part | Choice | Price | Stock |
| --- | --- | --- | --- |
| Board, case and battery | [Waveshare ESP32-S3-Touch-AMOLED-1.8](https://thepihut.com/products/esp32-s3-development-board-with-1-8-amoled-touch-display-368-x-448), "Board + 3.7V Lithium Battery" | £31.40 | Sold out |
| Fastener | [Magnetic badge back, 45 x 13 mm, self-adhesive](https://www.first4magnets.com/product/magnetic-name-badge-with-self-adhesive-plastic-back-45mm-x-13mm-19610) | £2.03 | In stock |
| Cable | USB-C, for charging and uploading | | Not included with the board |
| **Total** | | **£33.43** plus delivery | |

### Alternative: 1.75" round

It looks more like a badge, and has two microphones. The battery is the problem: in
Waveshare's drawings the cased version is only 12.1 mm deep and the battery socket shows
through the back, so there's probably no room for one inside. Plan on printing a deeper back.

| Part | Choice | Price | Stock |
| --- | --- | --- | --- |
| Board and case | [Waveshare ESP32-S3-Touch-AMOLED-1.75](https://thepihut.com/products/esp32-s3-1-75-amoled-round-touch-display-dev-board-466x466), "Standard + Case" | £38.20 | Sold out |
| Battery | [500 mAh LiPo with 1.25 mm plug](https://thepihut.com/products/500mah-3-7v-lipo-battery-1-25mm-picoblade-connector), 35 x 30 x 5 mm | £6.30 | In stock |
| Fastener | Same magnetic badge back | £2.03 | In stock |
| Deeper case back | 3D printed, still to be designed | | |
| **Total** | | **£46.53** plus delivery and printing | |

If you're printing a whole case anyway, the board without one is £32.80.

### If The Pi Hut stays sold out

Waveshare sells both direct: the [1.8"](https://www.waveshare.com/esp32-s3-touch-amoled-1.8.htm)
at $27.99 to $29.99 and the [1.75"](https://www.waveshare.com/esp32-s3-touch-amoled-1.75.htm)
at $29.99 to $39.99, before shipping and import costs. Waveshare's
[wiki](https://www.waveshare.com/wiki/ESP32-S3-Touch-AMOLED-1.8) says it only supplies the
battery in China, so a 1.8" from there needs its own:

- It has to be about **3.85 x 24 x 28 mm** to fit the case. Waveshare suggests 400 mAh.
- The 500 mAh one above is too big. The Pi Hut's
  [150 mAh one](https://thepihut.com/products/150mah-3-7v-lipo-battery-1-25mm-picoblade-connector)
  (26 x 21 x 4 mm, £5.60) is close to fitting, but holds well under half the charge.

### Before you plug in or pin on

- **Check the battery's polarity against the board.** The socket is a 1.25 mm 2-pin
  (MX1.25). Most hobby LiPos have a bigger plug, and even ones that fit can be wired the
  other way round, which can destroy the board.
- **Magnets and pacemakers don't mix.** Use a pin or clip if you, or anyone you might hug,
  has an implanted medical device.

## Battery life

This is the weak spot. Waveshare's figures for the 1.8" on a 400 mAh battery:

| State | Runtime |
| --- | --- |
| Screen at full brightness | about 1 hour |
| Screen off | 3 to 4 hours |
| Full low-power mode | about 6 hours |

The meter has to keep listening while the screen is dark, so the first build will probably
land at **3 to 6 hours**: one evening out, charged before each one. That range is a guess
from the table.

There's some hope of better. Someone who built
[a badge on the 1.75C](https://hackaday.com/2026/09/16/round-amoled-badge-does-all-kinds-of-cool-stuff/),
a close relative of the round board, got standby from 11.9 to 19.6 hours by changing the
firmware. That was standby, not listening.

What the design does about it:

- The screen is dark unless tapped or it's loud, the same as the LEDs.
- Black pixels on an AMOLED use almost no power, so the emptier the face, the less it costs.
- The picture stays still. Only the last state blinks.
- Wi-Fi and Bluetooth stay off, as in the LED version.

## What the screen shows

The colour fills the screen to the exact charge. The face and words change at the same
cut-offs as the LEDs in [battery-rules.md](battery-rules.md).

| Charge | Face | Words |
| --- | --- | --- |
| 81-100 | Big grin | Let's mingle |
| 61-80 | Smile | Going strong |
| 41-60 | Half-closed eyes, flat mouth | Bit peopled out |
| 21-40 | Heavy eyes, frown | Need a sit down |
| 6-20 | Asleep | Nearly done |
| 0-5 | Crossed-out eyes, blinking | Go home |

## What carries over in the firmware

| Part | Carries over? |
| --- | --- |
| `SocialBattery` rules and their desktop tests | Yes. They have no hardware code. The screen can use `charge()`, `level()` and `displayOn()` |
| `config.h` behaviour settings | Yes. Loudness thresholds need tuning for the new microphone |
| `config.h` pins, mic gain and tap threshold | No |
| `social_meter.ino` | No. The microphone, motion sensor and screen all need new code |

Waveshare's 1.8" board comes in [two revisions](https://github.com/waveshareteam/ESP32-S3-Touch-AMOLED-1.8)
with different screen and touch chips, so check which one arrives before choosing drivers.

## Next

- [ ] Decide between the 1.8" and the 1.75", or stay with LEDs.
- [ ] Buy the board and measure runtime with the microphone on and the screen off. If it
      can't last an evening, stop here.
- [ ] Write the new sketch around the existing `SocialBattery` rules.
- [ ] Wear it and check the words can be read from across a table.

The mock-up's lettering is Fredoka, under the
[SIL Open Font License](screen-mockup/fredoka-OFL.txt).
