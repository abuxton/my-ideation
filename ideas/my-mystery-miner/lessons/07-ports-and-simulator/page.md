<!-- What the web page adds after the steps in teach.sh. Everything else on the page comes from
     teach.sh, README.md and the lesson's scripts. After a change: ./do-nothing/do-nothing pages -->

## Your win

You can say what every socket on the board is for, and you've tried the parts without risking the real one.

## Check yourself

### How much can you safely put on an IO pin?

- [ ] Up to 5 volts
- [ ] Up to 12 volts
- [x] Up to 3.3 volts

Why: the pins are made for 3.3 volts, and 5 can kill the chip.

### Where would you connect a new I2C sensor?

- [x] The CN1 socket
- [ ] The P5 socket
- [ ] The speaker socket

Why: CN1 has power, ground and two pins, which is what most small sensors need.

### The tour works in the simulator. What does that prove?

- [ ] The real board works too
- [x] Our program works in Velxio
- [ ] The seller's software is safe

Why: the stand-in has different screen wires and no touch, and the seller's software never ran in it.

## Read next

[The community's pin guide for this board](https://github.com/witnessmenow/ESP32-Cheap-Yellow-Display/blob/main/PINS.md). Read "What pins are available on the CYD?" first.

## Stuck, or curious?

Ask your coding agent: "What could I build with only CN1 and one cheap sensor?"
