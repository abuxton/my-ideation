#!/usr/bin/env bash
# Tour the ports, then try them on a simulated board
#   ./lessons/07-ports-and-simulator/teach.sh --help      what's covered, modes, keys
#   ./lessons/07-ports-and-simulator/teach.sh --dry-run   read the whole lesson, run nothing
#   ./lessons/07-ports-and-simulator/teach.sh             do it, step by step
LESSON="$(cd "$(dirname "$0")" && pwd)"
cd "$LESSON" || exit 1
until [ -f do-nothing/do-nothing.sh ] || [ "$PWD" = / ]; do cd ..; done
TOOL="$PWD/do-nothing/do-nothing.sh"
# Run from this idea's folder, so backup/ and the rest stay where git ignores them.
cd "$LESSON/../.." || exit 1
. "$TOOL" || exit 1

DN_TITLE="Tour the ports, then try them on a simulated board"
DN_DESC="Find out what every socket and button on your board is for. You will:
- name each port you can see, and learn what it could do
- learn what never to plug in
- start Velxio, an open-source simulator, on your own computer
- try the same parts on a simulated ESP32 and screen
You only need the board to look at. Leave it unplugged."

VELXIO="http://localhost:3080/editor"

dn_steps() {
  # ── Part 1: the tour ───────────────────────────────────────────────
  manual "Get the board ready to look at" \
"1. Unplug everything from it.
2. Turn it over, so the screen faces down.
3. Turn it so the two USB sockets are at the bottom.
You should see a silver box marked ESP-32S at the top. All the directions in this tour use this view."

  explain "What's a port?" \
"A port is a place where the board can talk to something else. Behind most of them is a pin on the main chip, with a name like IO22. The IO stands for input and output.

A pin can do two simple jobs:
- output: switch between 0 and 3.3 volts, to turn something on
- input: notice whether it's being given 0 or 3.3 volts
Everything else, such as pictures and sound, is those two jobs done very quickly."

  explain "Bottom right: two USB sockets" \
"USB1 is the bigger, rounder one (USB-C). USB2 is micro-USB.
- What they do: give the board power, and let your Mac talk to it.
- How: both go to the chip marked CH340C, just above them. It turns USB into the simple serial signals that the ESP32 understands.
- Good to know: use one at a time. A USB-C to USB-C cable may not power this kind of board, so use a USB-A to USB-C cable or adapter if nothing happens."

  explain "Bottom left: P5, power and serial" \
"P5 has four pins: VIN, TX, RX and GND.
- VIN takes 5 volts in, instead of USB.
- GND is ground, the return path that every circuit needs.
- TX is the board talking. RX is the board listening.
- What it could do: talk to another board, or show you what the software says as it starts.
- Watch out: TX and RX share their wires with USB. Never power VIN and USB at the same time."

  explain "Left edge: a socket for a speaker" \
"Its label starts SPEA, and the case hides the rest. This small two-pin socket drives a little speaker, through an amplifier chip.
- Its pin is IO26, which can make a real changing voltage, not just on and off.
- What it could do: beeps, alarms and rough music.
- Watch out: neither pin is ground, so only connect a bare speaker. Don't connect headphones, or another amplifier."

  explain "Top left: RST and BOOT" \
"These are the two small buttons.
- RST, the upper one, restarts the chip. It wipes nothing.
- BOOT, the lower one, is on IO0. Hold it while the board gets power and the chip waits for new software. You used that in lesson 1.
- What it could do: once a program is running, BOOT is an ordinary button that your own program can read."

  explain "Top right: the connector with IO35, IO22 and IO21" \
"This is the upper of two four-pin sockets on the right edge. Its labels say GND, IO35, IO22 and IO21.
- IO35 can only listen. It's good for reading a knob or a sensor.
- IO22 is free to use, in or out.
- IO21 also controls the lamp behind the screen, so it isn't really free.
- Watch out: there's no power pin here, so a sensor has to get its 3.3 volts from CN1."

  explain "Below it: CN1, the most useful one" \
"Its labels say GND, IO22, IO27 and 3.3V. It has everything a small gadget needs: power, ground and two pins.
- What it could do: connect I2C sensors, which share two wires. That covers thermometers, clocks, small displays and some RFID readers.
- IO22 here is the same pin as on the socket above, so don't use it for two things.
- On some boards like this, people report that IO22 isn't connected on CN1. Test before you blame your code."

  explain "Right edge: the memory card slot" \
"The large metal box marked TF takes a microSD card.
- It uses IO18, IO19, IO23 and IO5.
- What it could do: hold pictures, sounds, logs or settings.
- Watch out: use a blank card. If software you don't trust is on the board, don't put that card in your Mac afterwards without care."

  explain "Things you can see that aren't sockets" \
"- LED1, the white square near CN1, is a red, green and blue light on IO4, IO16 and IO17. It works backwards: 0 is on.
- The gold socket on the silver box is for an outside aerial. The wavy pattern above it is the aerial it uses now.
- U4 is an empty space for a chip that wasn't fitted. We don't know which.
- S1, S3 and S5 are bare test pads. We don't know what they connect to, so leave them alone.
- On the front, a tiny part beside the screen senses light, on IO34.
- The screen is touched as well as seen. That part uses five more pins: IO25, IO32, IO33, IO36 and IO39."

  explain "The rules for plugging things in" \
"1. Unplug the power before you connect or move anything.
2. Never put 5 volts on an IO pin. They're made for 3.3 volts, and 5 can kill the chip.
3. Read the label for every pin. The sockets look alike, but their pins are in different orders.
4. Don't connect a bare battery. There's no charger on this board.
5. A pin can light a small LED through a resistor. It can't run a motor.
6. While the seller's software is on the board, don't connect it to anything you care about."

  # ── Part 2: start the simulator ────────────────────────────────────
  explain "Why simulate it?" \
"You can't break a simulated board, and it can't join your Wi-Fi. If you wire something wrongly, you click undo.

Velxio is free, open-source software that runs in a container and shows up in your browser. It runs a real copy of MicroPython on an imitation ESP32 chip. You used the same simulator, for the Pico, in your advent calendar lessons. The Pico runs inside a web page. The ESP32 needs a helper program, which is why this one needs Docker.

We only run our own program in it. The seller's software stays in the safe lab from lesson 4."

  cmd "Check Docker is running" \
"You should see a version for the client and one for the server. If there's no server, open Docker Desktop and try again. If there's no docker at all, lesson 4's README says how to get it." \
"docker version"

  cmd "Start Velxio" \
"The script prints itself first. Read the options: only your own computer can open it, and it can't look up internet addresses. The first time, it downloads about 1.5 GB and uses about 7 GB of disk. You should see 'Velxio is ready'." \
"$(show_and_run "bash" 03_start.sh)"

  cmd "See the program we'll run" \
"This is ours, in MicroPython. You don't need to understand it all. Look for:
- the pins near the top, which match the tour you just did
- SIMULATOR = True, explained in the next step
- the STOPS list near the end: seven parts to try
Press q to leave." \
"less $LESSON/01_board_tour.py"

  explain "What's different from your board" \
"Velxio has no copy of your exact board, so we build a stand-in: a plain ESP32 with the same parts on the same pins. These things differ:
- Three of the screen's wires. Yours uses IO14, IO13 and IO12. Velxio only draws a screen on IO18, IO23 and IO19.
- The screen's chip. This one is an ILI9341. Yours is probably an ST7789, which is a close cousin.
- No touch. The open-source version has no touchscreen.
- The backlight. The program dims it, but the simulated screen stays bright.
- A knob and a yellow light, which we added to give two of the sockets something to do.
- Bigger resistors would be normal for the colour light. These are small so that you can see it."

  cmd "Wire up the stand-in" \
"This script holds the list of wires, one line for each. It writes a project file that Velxio can open. You should see 'Wired 11 parts to the ESP32.'" \
"$(show_and_run "python3" 02_wire_it.py)"

  # ── Part 3: try it ─────────────────────────────────────────────────
  guide "$VELXIO" "Open the simulator" \
"Your browser should show a list of starting points. Press Cancel, because we have our own."

  manual "Open the project" \
"1. In Velxio, click File, then 'Open project...'
2. Go to this lesson's my-mystery-miner folder, then simulator.
3. Choose cyd-tour.vlx.
4. When it asks 'Load project?', click Load. There's nothing of yours to lose yet.
You should see an ESP32 in the middle, a screen above it and coloured wires. The program is on the left. If you can't see everything, use the minus button at the bottom right, or drag the background."

  manual "Run it" \
"1. Click the green triangle at the top.
2. Wait about 10 seconds. Your browser may fetch MicroPython from micropython.org first. If it can't, Velxio uses its own copy.
3. Look at the simulated screen.
You should see 'Stop 1 of 7' and red, green and blue bars. A panel at the bottom shows what the program says."

  manual "Visit the seven stops" \
"Click the green BOOT button to move on. Hold each click for a moment, like a real press.
1. Screen: three coloured bars.
2. Backlight: the bar shows how bright the lamp would be.
3. Colour light: red, green, then blue, on the small light.
4. Light sensor: click the blue sensor board, then drag Illumination. A lower number means more light.
5. Speaker: a short beep about once a second. Check your volume.
6. Top connector: click the knob and turn it. The number goes from 0 to 4095.
7. CN1 connector: the yellow light goes on and off."

  manual "Change something" \
"1. Click the red square to stop.
2. In the program, find freq=440 in speaker_stop, and make it 880.
3. Run it again and go to stop 5.
The beep should be higher. Next, try the words in STOPS, but keep each one to 14 letters. If it breaks, open cyd-tour.vlx again to go back."

  # ── Part 4: tidy up ────────────────────────────────────────────────
  cmd "Stop the simulator" \
"This removes the running copy. Changes you made in the browser are lost, unless you used File, then 'Export project (.vlx)'. The download stays, so it starts quickly next time." \
"docker rm -f velxio"

  explain "Recap" \
"You can now say what every port is for:
- USB and P5: power, and talking to a computer
- CN1: the best place for a new sensor
- the socket above it: a knob or sensor on IO35
- the left edge: a small speaker
- TF: a memory card
And three rules: power off first, 3.3 volts only, and check every label.

To get the disk space back, delete the image with 'docker image ls', then 'docker rmi' and its ID."
}

dn_main "$@"
