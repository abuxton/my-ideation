# Hardware

Checked on 30 December 2026 from product pages and repositories. Nothing here
has been bought or tested.

## Stage 1: an ESP32 with a screen and a camera

The camera has to face away from the screen, so you can hold the device up and
look "through" it. That rules out some otherwise good boards.

| Board | Screen | Camera | Motion sensors | Fit |
|---|---|---|---|---|
| [Waveshare ESP32-S3-Touch-LCD-2](https://docs.waveshare.com/ESP32-S3-Touch-LCD-2) | 2 inch touch, 240 x 320 | Connector for an OV2640 or OV5640 | Accelerometer and gyroscope | **Start here.** Aim the camera backwards on its ribbon cable |
| [M5Stack CoreS3](https://docs.m5stack.com/en/core/CoreS3) | 2 inch touch, 320 x 240 | Built in, 0.3 MP, faces you | Accelerometer and gyroscope. Only the original version has a compass | Tidy, but the camera points the wrong way |
| [LilyGO T-Glass](https://www.cnx-software.com/2024/07/01/lilygo-t-glass-esp32-powered-smart-glasses-with-1-1-inch-prism-display-imu-microphone/) | Prism you wear, 126 x 126 visible | None | Accelerometer and gyroscope | A cheap wearable test at about $48 in 2024. Stock has been patchy |

### Parts for stage 1

- Waveshare ESP32-S3-Touch-LCD-2
- OV5640 or OV2640 camera with a ribbon long enough to face backwards. Check
  whether the board you order includes one.
- GPS module with a built-in compass. The board has no compass, and without one
  it can't tell which way you are facing.
- 3.7 V lithium battery with an MX1.25 plug. Check the polarity before plugging it in.

**Check first:** a camera and a screen use most of an ESP32-S3's pins. Confirm
from the board's schematic that a serial port for GPS and an I2C connection for
the compass are free. If they aren't, a phone can send its GPS position over
Bluetooth, but the compass still has to be on the device.

### What an ESP32 can and can't do

It should manage a camera preview, a few labels, and focus and zoom. It won't
recognise a street from the camera image. That job, called visual positioning,
needs a phone or a server.

## Stage 2: open source glasses

| Glasses | Display | Camera | What is open |
|---|---|---|---|
| [Brilliant Labs Halo](https://github.com/brilliantlabsAR/docs/blob/main/halo/hardware.md) | Colour, 256 x 256 drawable, one eye | 640 x 480 | [Firmware](https://github.com/brilliantlabsAR/halo-firmware), SDK and app. Some chip vendor code has its own licence |
| [OpenSource-Ai-Glasses](https://github.com/Iam5tillLearning/OpenSource-Ai-Glasses) | Optional, 640 x 480, 30 degree view | 1080p | Embedded Linux software. No schematics mentioned |
| [Mentra Live](https://oxivue.com/guides/open-source-smart-glasses) | None | Yes | [MentraOS](https://github.com/Mentra-Community/MentraOS), Apache 2.0 |
| [Project North Star](https://github.com/projectnorthstar/Documentation) | Wide, both eyes | Added separately | Headset design. Tethered to a PC, so not for walking around |

**Halo is the best match.** It has a colour display, a camera, a compass, and
firmware that owners can change and load over Bluetooth. It has two limits:

- Its display is small and sits at the edge of your view. It suits a radar, a
  horizon strip and one card, not colour painted over the whole street.
- It has an accelerometer and a compass but no gyroscope, so labels may lag when
  you turn your head. Its software always reports a heading of 0, so the
  compass has to be calibrated and worked out on the phone.

## Stage 3: the full overlay

No open source glasses I found offer a wide colour view that you can walk around in. The
nearest product is [XREAL AURA](https://www.arcompare.com/ar-glasses/xreal-project-aura/):
a 70 degree view, position tracking, and a pocket computer on a cable, from
$1,099 in the US. It runs Android XR, which can
[fix content to real-world coordinates](https://developer.android.com/blog/posts/build-android-xr-devices-tools).
It isn't open hardware.

[XRLinuxDriver](https://github.com/wheaney/XRLinuxDriver) lets Linux read head
movement from many XREAL, VITURE, Rokid and RayNeo glasses. That would allow an
open source computer with off-the-shelf glasses, although some of those glasses
rely on closed vendor code.
