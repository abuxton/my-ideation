<!-- What the web page adds after the steps in teach.sh. Everything else on the page comes from
     teach.sh, README.md and the lesson's scripts. After a change: ./do-nothing/do-nothing pages -->

## Your win

You can take unknown software apart without running it, in a lab you've tested yourself.

## Check yourself

### The lab fails to reach a website. What does that show?

- [ ] Docker needs to be restarted
- [ ] The backup has been damaged
- [x] The lab has no network

Why: that step is meant to fail. It proves the wall is there.

### esptool says a program's hash is valid. What does that mean?

- [x] The program is complete
- [ ] The program is trustworthy
- [ ] The program is open-source

Why: the hash shows that nothing is missing or damaged. It says nothing about what the program does.

### You found nothing bad. Can you call the software safe?

- [ ] Yes, every part was read
- [x] No, reading can't show everything
- [ ] Yes, the lab tested it

Why: reading text can't show everything a program does, and the lab never ran it.

## Read next

[Docker Engine security](https://docs.docker.com/engine/security/). Read "Linux kernel capabilities" first: it explains the powers that `--cap-drop ALL` takes away.

## Stuck, or curious?

Ask your coding agent: "Which wall in 01_start.sh would I miss most if it wasn't there?"
