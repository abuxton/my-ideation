# my-ideation

Ideation instead of a sprawling set of small repos: a small repo full of
sprawling ideas.

This is an incubator. It holds things that are too small to be their own
project, such as scripts, sketches, notes and half-formed experiments, until
they earn a repo of their own or get parked.

## Ideas

| Idea | Status | What it is |
|---|---|---|
| [my-social-meter](ideas/my-social-meter/) | growing | A comedy badge whose 5 LEDs drain as people talk and you move around |
| [my-mystery-miner](ideas/my-mystery-miner/) | growing | Finding out what a very cheap "bitcoin miner" really is, without trusting it |
| [my-zoltar](ideas/my-zoltar/) | growing | A fortune-teller that talks with Claude, listens and remembers its guests |
| [my-staff-badge](ideas/my-staff-badge/) | seed | A wearable screen that shows your staff badge, with a Flipper Zero for the RFID half |
| [my-yellow-display](ideas/my-yellow-display/) | seed | Giving a cheap "bitcoin miner" touchscreen board a better job, starting with a GitHub desk display |
| [my-world-hud](ideas/my-world-hud/) | seed | A heads-up display that lights up the places around you and lets you zoom in on them |

Status is one of:

- **seed**: written down, nothing built
- **growing**: being worked on
- **parked**: stopped for now, kept for reference
- **graduated**: moved to its own repo, with a link to it

## Add an idea

**Just a thought?** [Open an idea issue](https://github.com/abuxton/my-ideation/issues/new?template=idea.yml).
One sentence is enough.

**Something to keep?** Give it a folder:

```bash
cp -r ideas/_template ideas/my-idea
```

Fill in `ideas/my-idea/README.md`, then add a row to the table above. Only the
first section of the template matters. Delete the rest if it doesn't help.

Each folder stands alone. It can use any language or tool, and it keeps its own
dependencies and instructions. Nothing is shared between ideas, so any of them
can be lifted out later.

## Graduate an idea

An idea is ready for its own repo when it needs its own issues, releases or CI,
or when someone else depends on it.

1. Create an empty repo for it on GitHub.
2. From the root of this repo, on an up-to-date `main`, push the folder there
   with its history:

   ```bash
   git subtree split --prefix=ideas/my-idea -b graduate/my-idea
   git push git@github.com:abuxton/my-idea.git graduate/my-idea:main
   git branch -D graduate/my-idea
   ```

3. Add a license to the new repo.
4. Delete the folder here, set its status to **graduated** and link the new
   repo in the table.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The code of conduct, security policy
and support guide come from [abuxton/.github](https://github.com/abuxton/.github).

## License

Released into the public domain under the [Unlicense](LICENSE), unless an idea's
folder has its own license file.
