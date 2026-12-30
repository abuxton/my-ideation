# A tour of the board's ports, in MicroPython.
# It runs on the simulated ESP32. Press the BOOT button for the next stop.
# This is our own program. Nothing from the seller is in it.
from machine import ADC, PWM, Pin, SPI
import framebuf
import time

# ── The pins, as they are wired on your board ──────────────────────────
backlight = PWM(Pin(21), freq=1000)
boot = Pin(0, Pin.IN, Pin.PULL_UP)       # reads 0 while it's pressed
rgb = [Pin(n, Pin.OUT, value=1) for n in (4, 16, 17)]  # 1 is off, 0 is on!
speaker = Pin(26, Pin.OUT, value=0)
light = ADC(Pin(34), atten=ADC.ATTN_11DB)
knob = ADC(Pin(35), atten=ADC.ATTN_11DB)
extra = Pin(27, Pin.OUT, value=0)

# Velxio only draws a screen that's on the ESP32's other SPI bus. So these
# three pins differ in the simulator. On your board, set this to False.
SIMULATOR = True
if SIMULATOR:
    BUS, CLOCK, DATA_OUT, DATA_IN = 2, 18, 23, 19
else:
    BUS, CLOCK, DATA_OUT, DATA_IN = 1, 14, 13, 12

# ── The screen: send it commands and dots, one bit at a time ───────────
spi = SPI(BUS, baudrate=20_000_000,
          sck=Pin(CLOCK), mosi=Pin(DATA_OUT), miso=Pin(DATA_IN))
cs = Pin(15, Pin.OUT, value=1)           # 0 means "screen, this is for you"
dc = Pin(2, Pin.OUT, value=0)            # 0 for a command, 1 for data
WIDTH = 240


def send(command, data=b""):
    cs(0)
    dc(0)
    spi.write(bytes([command]))
    dc(1)
    if data:
        spi.write(data)
    cs(1)


def colour(red, green, blue):
    """Pack a colour into the two bytes the screen wants."""
    value = (red & 0xF8) << 8 | (green & 0xFC) << 3 | blue >> 3
    return (value & 0xFF) << 8 | value >> 8


BLACK, WHITE = colour(0, 0, 0), colour(255, 255, 255)
AMBER, GREY = colour(255, 170, 0), colour(70, 70, 70)
strip_bytes = bytearray(WIDTH * 24 * 2)  # one strip, 24 dots high
strip = framebuf.FrameBuffer(strip_bytes, WIDTH, 24, framebuf.RGB565)


def show_strip(y):
    """Copy the strip to the screen, starting y dots from the top."""
    last_x, last_y = WIDTH - 1, y + 23
    send(0x2A, bytes([0, 0, last_x >> 8, last_x & 255]))
    send(0x2B, bytes([y >> 8, y & 255, last_y >> 8, last_y & 255]))
    send(0x2C, strip_bytes)


small = framebuf.FrameBuffer(bytearray(8 * 15), 15 * 8, 8, framebuf.MONO_HLSB)


def line(row, text, ink=WHITE, paper=BLACK):
    """Write one of the 13 lines. Each holds 14 letters, drawn double size."""
    strip.fill(paper)
    small.fill(0)
    small.text(text, 0, 0)
    for x in range(len(text) * 8):
        for y in range(8):
            if small.pixel(x, y):
                strip.fill_rect(8 + x * 2, 4 + y * 2, 2, 2, ink)
    show_strip(row * 24)


def bar(row, value, ink=AMBER):
    """Draw a number from 0 to 4095 as a bar."""
    strip.fill(BLACK)
    strip.fill_rect(8, 4, 224, 16, GREY)
    strip.fill_rect(8, 4, 224 * value // 4095, 16, ink)
    show_strip(row * 24)


def start_screen():
    send(0x01)                           # reset
    time.sleep_ms(150)
    send(0x11)                           # wake up
    time.sleep_ms(120)
    send(0x3A, b"\x55")                  # two bytes for each dot
    send(0x36, b"\x48")                  # upright, and blue before red
    send(0x29)                           # show the picture
    backlight.duty(1023)


# ── The stops. "tick" goes up by one, about 20 times a second ──────────
def screen_stop(tick):
    if tick == 0:
        for row, ink in ((7, colour(255, 0, 0)), (8, colour(0, 255, 0)),
                         (9, colour(0, 0, 255))):
            line(row, "", paper=ink)


def backlight_stop(tick):
    level = abs(tick * 64 % 2046 - 1023)
    backlight.duty(level)
    if tick % 4 == 0:
        bar(8, level * 4)


def rgb_stop(tick):
    lit = tick // 20 % 3
    for number, pin in enumerate(rgb):
        pin(number != lit)               # backwards: 0 turns it on
    if tick % 20 == 0:
        line(8, ("Red: IO4", "Green: IO16", "Blue: IO17")[lit], AMBER)


def light_stop(tick):
    if tick % 10 == 0:
        value = light.read()
        line(8, "Reads {}".format(value), AMBER)
        bar(9, value)


def speaker_stop(tick):
    if tick % 20 == 0:                   # a short beep: 440 waves a second
        beep = PWM(speaker, freq=440, duty=512)
        time.sleep_ms(200)
        beep.deinit()
        speaker.init(Pin.OUT, value=0)


def knob_stop(tick):
    if tick % 10 == 0:
        value = knob.read()
        line(8, "Reads {}".format(value), AMBER)
        bar(9, value)


def extra_stop(tick):
    extra(tick // 20 % 2)
    if tick % 20 == 0:
        line(8, "IO27 is {}".format("ON" if extra() else "off"), AMBER)


# name, pins, what to look for (14 letters a line), and what it does
STOPS = (
    ("Screen", "14 13 12 15 2", "Three colours", screen_stop),
    ("Backlight", "IO21", "Lamp dims", backlight_stop),
    ("Colour light", "IO4 16 17", "0 is on!", rgb_stop),
    ("Light sensor", "IO34", "Click on it", light_stop),
    ("Speaker", "IO26", "Beeps", speaker_stop),
    ("Top connector", "IO35", "Turn the knob", knob_stop),
    ("CN1 connector", "IO27", "Yellow light", extra_stop),
)


def everything_off():
    backlight.duty(1023)
    for pin in rgb:
        pin(1)
    extra(0)


def visit(number):
    """Show one stop until BOOT is pressed and let go."""
    name, pins, look_for, action = STOPS[number]
    everything_off()
    words = {0: "Stop {} of {}".format(number + 1, len(STOPS)),
             2: name, 3: pins, 5: look_for, 12: "BOOT for next"}
    for row in range(13):
        line(row, words.get(row, ""), AMBER if row == 2 else WHITE)
    print("Stop {}: {} ({})".format(number + 1, name, pins))
    tick = 0
    while boot():
        action(tick)
        tick += 1
        time.sleep_ms(50)
    while not boot():
        time.sleep_ms(20)


start_screen()
stop = 0
while True:
    visit(stop)
    stop = (stop + 1) % len(STOPS)
