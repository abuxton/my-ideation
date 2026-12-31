# my-world-hud

A heads-up display that makes the world more interactive. Look down a street and
the places around you light up in a vivid, colourful layer. Focus on one and
zoom in for its details, such as a restaurant's opening times and menu. Look
towards the horizon and more and more can be brought into focus.

The idea dates from when Google Glass appeared. The plan is to build it in the
open: start with an ESP32 that has a screen and a camera, then move the same
software onto open source glasses.

The focus and zoom work in a [simulator](#try-it) you can run on a laptop.
Nothing runs on hardware yet.

![The simulator: East Grinstead High Street looking west, with a shop in focus](docs/simulator.png)

## Try it

Open [simulator/index.html](simulator/index.html) in a browser. There is nothing
to install.

You stand at the east end of the High Street in East Grinstead, West Sussex,
looking west. The buildings, shops and opening times are real, from
OpenStreetMap. [Where each part comes from](docs/data-sources.md#the-real-street)

| To | Mouse or touch | Keyboard |
|---|---|---|
| Look around | Drag, or click a label to turn to it | Arrow keys |
| Focus | Hold a place in the middle for half a second | The same |
| Zoom in: times, menu, route | Click | Enter |
| Go back | Go back button | Esc |
| Reach towards the horizon | Scroll, or slide Reach | `+` and `-` |
| Walk | | W A S D |
| Hide everything | Hide layer button | H |

**Glasses** only adds light to the scene, as a see-through display does.
**Handheld** is the 240 x 320 screen from stage 1. **5 m GPS error** gives the
layer a position that drifts around the real one, so you can watch labels slide
off their shopfronts.

The rules live in [core/](core/) as plain C++, which is what the ESP32 and the
glasses would run. The browser runs that same code, compiled to WebAssembly.
`make test` checks the rules. `make wasm` rebuilds the simulator after a change
and needs [Zig](https://ziglang.org/download/).

### What it showed

- **A real street is crowded.** About 50 places fall in view from one spot and
  only seven get a label. Ranking by distance alone labelled the shops at your
  elbow and nothing in the middle, so where you face now counts too.
- **The adverts Google sells aren't about what you can see.** A search for
  restaurants from this spot returned one advert, for a hotel 5 km away. The
  offers worth showing were on the shops' own websites.
- **Labels show through walls.** The map has no idea what is hidden behind a
  building, so places round the corner look as if they are in front of you.
- **Midday is the hard case.** Added light washes out against a bright sky, even
  with slightly tinted lenses. Compare 13:00 with 21:00.
- **An opened card has to hold still.** Once you zoom in, it stays until you look
  more than 25 degrees away. Otherwise reading a menu would lose it.

## What it looks like

```text
  - - - - - - - - - - - - horizon - - - - - - - - - - - -
     . museum 900 m      . park 1.2 km      . station 2 km     far: dots

        [ Books ]              [ Cinema ]                      middle: names
          300 m                   250 m

  +----------------+
  | NOODLE BAR     |        ( Cafe )       ( Pharmacy )        near: colour
  | Open to 22:00  |          40 m             60 m
  | Menu   Route   |
  +----------------+
     in focus
```

1. **Scan.** Colour shows the kind of place, and size shows how near it is.
2. **Focus.** Hold a place in the centre of your view and it grows. The rest dims.
3. **Zoom.** Open it for opening times, then the menu, then a route.
4. **Reach.** Push the focus out to the horizon to bring distant places forward.

[How the OS and the UI/UX could work](docs/os-and-ux.md)

## Where to start

| Stage | Hardware | What it proves |
|---|---|---|
| 1. Handheld window | ESP32-S3 board with a screen and a rear-facing camera, plus GPS and a compass | Labels land on the right places, and focus and zoom feel good |
| 2. Glasses | [Brilliant Labs Halo](https://brilliant.xyz/products/halo), $399, open firmware | The same layer works in a small display you wear |
| 3. Full overlay | Wide-view AR glasses | Vivid colour across the whole view |

Stage 1 is a window you hold up, not something you see through. That is enough
to test the idea, and the code can carry over.

[Boards and glasses compared](docs/hardware.md)

## What the research changed

- **Google has no public feed of map adverts that I could find.** Its Places
  data has no sponsored field, so adverts need another source.
- **Google's Places data has no menu field.** It has opening times and a website
  link. OpenStreetMap has a tag for a menu link.
- **GPS alone puts near labels in the wrong place.** A 5 m error is about 14
  degrees on a shop 20 m away, but only 3 degrees at 100 m. Distant places are
  the easy part, so the horizon view comes first.

[Where the data comes from](docs/data-sources.md)

## Next

- [x] Run the scan, focus and zoom logic on a laptop
- [ ] Try the simulator and tune the timings and distances in `core/Hud.h`
- [ ] Buy the stage 1 parts, after checking the board has pins free for GPS and a compass
- [ ] Show the camera on the screen with one label fixed to a compass bearing
- [x] Load real places from OpenStreetMap for one street
- [ ] Walk that street with the stage 1 hardware

## Notes

- `simulator/streets/east-grinstead.js` is OpenStreetMap data under the
  [Open Database Licence](https://www.openstreetmap.org/copyright), not the
  Unlicense. Keep the credit if you reuse it.
- Google Maps already does part of this on a phone. [Lens in Maps](https://9to5google.com/2024/01/19/google-maps-lens/)
  overlays nearby places on the camera view. The difference here is glasses,
  open hardware, and the zoom from street to horizon.
- [Hyper-Reality](https://www.dezeen.com/?p=906298), a short film by Keiichi
  Matsuda, shows a city drowned in this kind of layer. It is a good picture of
  what to avoid.
