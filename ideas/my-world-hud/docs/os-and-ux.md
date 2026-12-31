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
  Focus       scan, focus, zoom, reach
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

| Band | Distance | What you see |
|---|---|---|
| Near | Under 100 m | Colour, name and open or closed |
| Middle | 100 m to 500 m | Name and distance |
| Far | Over 500 m | A dot on the horizon line |

Pushing the focus outwards moves these bands with it. Far places grow into names
and near ones fade, so the horizon becomes something you can browse.

### Focus and zoom

| Step | Handheld | Halo |
|---|---|---|
| Focus | Hold the place in the centre for about half a second | The same, by turning your head |
| Zoom in | Tap | Tap the frame |
| Go back | Swipe down | Double tap |
| Reach further | Slide up | Press the button |

Neither device tracks your eyes, so "looking at" something means pointing your
head or the device at it.

### Colour

- One bright colour for each kind of place, always with an icon or a word, so it
  doesn't rely on colour vision.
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
