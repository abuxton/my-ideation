#!/usr/bin/env python3
"""Wire up a stand-in for your board, and save it as a Velxio project.

    python3 02_wire_it.py          writes simulator/cyd-tour.vlx

Velxio has no model of the ESP32-2432S028. So this takes a plain ESP32 and
connects each part to the same pin that your board uses, with one exception:
three of the screen's wires. See SCREEN_BUS below.
"""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = Path("simulator/cyd-tour.vlx")

# name: (Velxio's part, across, down, settings)
PARTS = {
    "screen": ("ili9341", 560, -270, {}),
    "boot": ("pushbutton", 440, -150, {"color": "green", "label": "BOOT"}),
    "rgb": ("rgb-led", 700, 140, {"common": "anode"}),
    "r-red": ("resistor", 560, 250, {"value": "100"}),
    "r-green": ("resistor", 560, 275, {"value": "22"}),
    "r-blue": ("resistor", 560, 300, {"value": "22"}),
    "light": ("photoresistor-sensor", 10, -140, {"lux": "500"}),
    "knob": ("potentiometer", 230, -150, {"value": 512}),
    "speaker": ("buzzer", 60, 0, {}),
    "extra": ("led", 270, 150, {"color": "yellow", "label": "IO27"}),
    "r-extra": ("resistor", 150, 185, {"value": "220"}),
}
COLOURS = {"screen": "#22aaff", "boot": "#00cc66", "light": "#ff8800",
           "knob": "#cc66ff", "speaker": "#ff66aa", "r-extra": "#ffdd00",
           "extra": "#ffdd00", "r-red": "#ff7777", "r-green": "#77dd77",
           "r-blue": "#7799ff"}

# The exception. Your board uses 14, 13 and 12 here, but Velxio only draws a
# screen that's on 18, 23 and 19. On your board, those belong to the card slot.
SCREEN_BUS = [("18", "screen", "SCK"), ("23", "screen", "MOSI"),
              ("19", "screen", "MISO")]

# (ESP32 pin, part, the part's pin). These are your board's own pins.
WIRES = SCREEN_BUS + [
    ("15", "screen", "CS"), ("2", "screen", "D/C"), ("21", "screen", "LED"),
    ("EN", "screen", "RST"), ("3V3", "screen", "VCC"), ("GND.1", "screen", "GND"),
    ("0", "boot", "1.l"), ("GND.1", "boot", "2.l"),
    ("4", "r-red", "1"), ("16", "r-green", "1"), ("17", "r-blue", "1"),
    ("3V3", "rgb", "COM"),
    ("34", "light", "AO"), ("3V3", "light", "VCC"), ("GND.1", "light", "GND"),
    ("35", "knob", "SIG"), ("3V3", "knob", "VCC"), ("GND.1", "knob", "GND"),
    ("26", "speaker", "2"), ("GND.1", "speaker", "1"),
    ("27", "r-extra", "1"), ("GND.1", "extra", "C"),
]
# Wires that go from one part to another, through a resistor.
LINKS = [("r-red", "2", "rgb", "R"), ("r-green", "2", "rgb", "G"),
         ("r-blue", "2", "rgb", "B"), ("r-extra", "2", "extra", "A")]


def wire(number, start, start_pin, end, end_pin):
    colour = {"3V3": "#ff4444", "GND.1": "#000000"}.get(
        start_pin, COLOURS.get(end, COLOURS.get(start)))
    return {
        "id": "w{}".format(number), "color": colour, "waypoints": [],
        "start": {"componentId": start, "pinName": start_pin, "x": 0, "y": 0},
        "end": {"componentId": end, "pinName": end_pin, "x": 0, "y": 0},
    }


def project():
    ends = [("esp32", pin, part, part_pin) for pin, part, part_pin in WIRES] + LINKS
    return {
        "format": "velxio-project", "version": 1, "name": "cyd-tour",
        "exportedAt": "2026-12-30T00:00:00.000Z",
        "boards": [{
            "id": "esp32", "boardKind": "esp32-devkit-c-v4", "x": 340, "y": 60,
            "activeFileGroupId": "group-esp32", "languageMode": "micropython",
            "serialBaudRate": 115200,
        }],
        "fileGroups": {"group-esp32": [{
            "name": "main.py",
            "content": (HERE / "01_board_tour.py").read_text(encoding="utf-8"),
        }]},
        "components": [
            {"id": name, "metadataId": kind, "x": x, "y": y, "properties": settings}
            for name, (kind, x, y, settings) in PARTS.items()
        ],
        "wires": [wire(n, *end) for n, end in enumerate(ends, 1)],
        "activeBoardId": "esp32",
    }


if __name__ == "__main__":
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(project(), indent=2) + "\n", encoding="utf-8")
    print("Wired {} parts to the ESP32.".format(len(PARTS)))
    print("Saved", OUT)
