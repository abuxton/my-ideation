# my-world-hud

A heads-up display that makes the world more interactive. Look down a street and
the places around you light up in a vivid, colourful layer. Focus on one and
zoom in for its details, such as a restaurant's opening times and menu. Look
towards the horizon and more and more can be brought into focus.

The idea dates from when Google Glass appeared. The plan is to build it in the
open: start with an ESP32 that has a screen and a camera, then move the same
software onto open source glasses.

Nothing is built yet. This is the idea and the research behind it.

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

- [ ] Run the scan, focus and zoom logic on a laptop with made-up places
- [ ] Buy the stage 1 parts, after checking the board has pins free for GPS and a compass
- [ ] Show the camera on the screen with one label fixed to a compass bearing
- [ ] Load real places from OpenStreetMap for one street and walk it

## Notes

- Google Maps already does part of this on a phone. [Lens in Maps](https://9to5google.com/2024/01/19/google-maps-lens/)
  overlays nearby places on the camera view. The difference here is glasses,
  open hardware, and the zoom from street to horizon.
- [Hyper-Reality](https://www.dezeen.com/?p=906298), a short film by Keiichi
  Matsuda, shows a city drowned in this kind of layer. It is a good picture of
  what to avoid.
