# The OS and the UI/UX

This is a proposed design. The ranking, focus and layout parts are built in
[core/](../core/) and run in the [simulator](../README.md#try-it). The rest is not built.

## The OS: build a layer, not a kernel

Existing systems already handle drivers, Bluetooth and power. The new part is
the layer that turns "where am I looking?" into "what should I see?".

```text
  Places      OpenStreetMap, Google Places, local offers
     |
  Ranking     which few places matter right now
     |
  Focus       scan, focus, zoom, range
     |
  Layout      position + heading -> where each label goes
     |
  Drawing     one small driver per screen
     |
  Base OS     FreeRTOS (ESP32) | Zephyr (Halo) | Android XR
```

Ranking, focus and layout are plain C++ with no hardware in them. They can run
on a laptop with made-up places, which makes them quick to test. Each new device
then needs only a drawing driver and a sensor driver.

A phone does the heavy work: it fetches places, holds any API keys and ranks
results. The device tracks your head and draws.

| Base | Use it for |
|---|---|
| FreeRTOS, through ESP-IDF or Arduino | Stage 1 on the ESP32 |
| [Zephyr with Lua](https://github.com/brilliantlabsAR/halo-firmware) | Stage 2 on Halo. Start with Lua scripts and change the firmware only if they are too slow |
| [MentraOS](https://github.com/Mentra-Community/MentraOS) | Reaching other makers' glasses from one phone app. How freely it can draw is still to be checked |

## The UI/UX

### Distance decides detail

The range control sets the nearest and furthest place shown, from right beside
you to 6 km. Within it:

- Size falls with distance, by ratio: 20 m to 40 m counts as much as 1 km to 2 km.
- The nearer half gets a name, distance and open or closed. The rest gets a name
  and distance.
- Every place keeps a dot at its anchor point, even with no room for a label. A
  skyline shows as many dots, smaller the further away they are.

Raising the near end clears the street away, so the horizon can be browsed.

### In sight or hidden

| | In sight | Hidden |
|---|---|---|
| Where | Below the horizon line | Above it |
| Colour | Green | Yellow |
| Shape | Solid | Hollow dots, dashed lines |

A place is in sight when no building outline crosses the line from your eyes to
its front wall. Position and shape repeat what the colour says, for anyone who
can't tell green from yellow.

### Zooming out

Three views: from your eyes, raised behind you, and straight above. Each place
keeps its anchor point, colour and size through the zoom, and the colour always
means in sight *from the street*. A place picked from above stays picked on the
way down, and you turn to face it. A longer range lifts the top view higher.

### Sources

Each label has an icon for where its details came from, and each source can be
switched off. A place goes when all its sources are off. Its menu and offers go
with the source they came from.

| Icon | Source |
|---|---|
| Map | OpenStreetMap, which places everything. Only shown when it is the only source |
| Company | The business's own website |
| Listings | Other search sites |
| Google | Seen in Google Maps |
| Sponsors | Paid to be shown |

The Google icon is a plain G, not the logo.

### Focus and zoom

| Step | Handheld | Halo |
|---|---|---|
| Focus | Hold the place in the centre for about half a second | The same, by turning your head |
| Zoom in | Tap | Tap the frame |
| Go back | Swipe down | Double tap |
| Change the range | Slide up or down | Press the button |

Neither device tracks your eyes, so "looking at" something means pointing your
head or the device at it.

### Colour

- Green and yellow are kept for in sight and hidden. The kind of place is an icon
  on its card.
- See-through displays add light and can't show black. Use bright shapes and
  thin outlines, not dark panels.
- Closed places are dimmed, not hidden.

### Keeping it a pleasure to use

- Show at most seven labels at once. Group the rest as "+12 more".
- Leave the middle of the view clear until you focus on something.
- Mark adverts as adverts, and never let them outrank what you searched for.
- One action hides everything.
- It is for walking, not for driving or cycling.
- The camera is for lining up labels. Don't store or send images.
