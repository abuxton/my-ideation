# my-yellow-display

A cheap "bitcoin miner" turned out to be a small Wi-Fi and Bluetooth computer with a colour touchscreen. Once its original software is backed up, it can be wiped and given a better job. The first candidate is a desk display for GitHub pull requests and builds.

## Try it

Nothing to run yet. Don't wipe the board until the backup from the separate miner idea ([PR 6](https://github.com/abuxton/my-ideation/pull/6)) is done.

## What it could become

The desk display is a suggestion, not a decision. To lead with another one, swap it into the intro and "Next".

| Option | What it would do | Start from |
|---|---|---|
| **GitHub desk display** (suggested) | Show open pull requests and whether builds pass | [GitHub-Stats](https://github.com/ATOMNFT/ESP32-CYD-Projects/tree/main/GitHub-Stats) and [esp32-gh-dashboard](https://github.com/dmatking/esp32-gh-dashboard), which show repo stats and traffic |
| Clock and weather | Time, date and forecast on a desk | [Aura](https://github.com/Surrey-Homeware/Aura) |
| Smart home panel | Touch buttons and readings for Home Assistant | [ESPHome config for this board](https://community.home-assistant.io/t/esp32-2432s028r-sunton-2-8-cyd-config/780600) |
| Sensor station | Show and log temperature or air quality | [CYD-ESPHome-Sensors](https://github.com/gjashley/CYD-ESPHome-Sensors) |
| Macro pad | Bluetooth touch keys for a Mac | [CYD Stream Deck](https://github.com/gahingwoo/cyd-stream-deck) |
| Wi-Fi and Bluetooth scanner | List nearby networks and devices | Our own code |
| Retro toy | Arcade games, or internet radio with a speaker added | [Galagino](https://github.com/harbaum/galagino), [PhilRadio](https://github.com/mogrikid/PhilRadio) |

None of these projects has been tried or checked for safety yet. Read the code before flashing any of them.

## Next

- [ ] Back up the original software
- [ ] Pick an option from the table
- [ ] Get "hello" on the screen with our own code, with Wi-Fi off
- [ ] Join a guest Wi-Fi network and show open pull requests for one public repo, with no GitHub token
- [ ] Add build status, then decide whether private repos are worth storing a token on the board

## Notes

### The board

It is an `ESP32-2432S028`, known as the "Cheap Yellow Display". This comes from photos and community docs. Nobody has connected it yet.

- **Screen:** 2.8 inch, 320 x 240, resistive touch.
- **Two USB ports:** this board has USB-C and micro-USB. Owners of that version [report wrong colours with the usual `ILI9341` display driver, fixed by using `ST7789`](https://www.github.com/moononournation/Arduino_GFX/discussions/414). Try that first if colours look wrong. Example projects may need the same change.
- **Spare pins:** only [three easy ones](https://github.com/witnessmenow/ESP32-Cheap-Yellow-Display/blob/main/PINS.md), IO22, IO27 and IO35, and IO35 is input only.
- **Also on it:** a colour LED, a speaker connector and a microSD slot.
- **Limits:** little memory for images, no camera or microphone, and 2.4 GHz Wi-Fi only.

### Keeping it safe

- Wi-Fi details and tokens stay out of git. This repo is public.
- Anyone holding the board may be able to read what is stored on it. If it ever needs a GitHub token, use a read-only one limited to chosen repos, with an expiry date.
- Without a token, GitHub allows [60 requests an hour](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api), shared by everything on the same internet connection. Refreshing one repo every 5 minutes fits.

### Links

- [Community docs for this board](https://github.com/witnessmenow/ESP32-Cheap-Yellow-Display) and its [project list](https://github.com/witnessmenow/ESP32-Cheap-Yellow-Display/blob/main/PROJECTS.md)
