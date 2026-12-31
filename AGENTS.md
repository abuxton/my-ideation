# AGENTS.md

This repo is an incubator: many small, unrelated ideas, each in its own folder under `ideas/`. The [README](README.md) says how ideas are added and graduate; [CONTRIBUTING.md](CONTRIBUTING.md) says how changes are made. **The repo is public**, so treat every commit as published.

## Layout

| Path | What it is |
|---|---|
| `ideas/<name>/` | One idea, with its own README, language, dependencies and `.gitignore` |
| `ideas/_template/` | The starting point for a new idea |
| `do-nothing/` | The shared tool for writing do-nothing lessons |
| `tmp/` | Scratch files. Never committed |

## Working on an idea

- Read the idea's `README.md` first, and any `AGENTS.md` inside its folder. The closest file wins.
- Keep a change to one idea, inside its folder, plus its row in the README table.
- Don't make one idea depend on another, or add a build, dependency or linter for the whole repo. An idea must be able to leave with `git subtree split`.
- New idea: `cp -r ideas/_template ideas/my-idea`, fill in its README, and add a table row with a status of seed, growing, parked or graduated.
- Put ignore rules for an idea in that idea's `.gitignore`.
- Rough is fine, but keep claims true. Say what is untested, planned or guessed.

## Do-nothing lessons

A do-nothing lesson walks someone through a procedure. It explains each step, shows the exact command, and runs nothing unless they choose to. Use one when an idea has steps a person must follow by hand: setup, wiring, flashing a board, a risky or rarely done job. Don't use one for work that should simply be a script, or anything that must run unattended.

**Before writing or changing a lesson, read [do-nothing/AUTHORING.md](do-nothing/AUTHORING.md) and follow it.** It covers step types, structure, diagrams and web pages. The rules below are only what differs in this repo.

```bash
./do-nothing/do-nothing kits       # kinds of starter kit
./do-nothing/do-nothing new scripting ideas/my-idea/lessons/01-first "My first lesson"
./do-nothing/do-nothing list       # every lesson in the repo
./do-nothing/do-nothing check      # check them all; runs none of their commands
./ideas/my-idea/lessons/01-first/teach.sh --dry-run    # read it as the learner will
```

- **Lessons live in `ideas/<name>/lessons/NN-name/`**, not in a `lessons/` folder at the top. List them in the idea's README, not the root one.
- **A lesson that creates files must run from its idea's folder.** A new lesson runs from the repo root, because that's where `do-nothing/` is, so a bare `backup/` or `.venv/` lands where the idea's `.gitignore` doesn't apply. In `teach.sh`, replace the `. do-nothing/do-nothing.sh || exit 1` line with this, as the `my-mystery-miner` lessons do:

  ```bash
  TOOL="$PWD/do-nothing/do-nothing.sh"
  cd "$LESSON/../.." || exit 1
  . "$TOOL" || exit 1
  ```

  `check` then can't spot a numbered script that a step names but doesn't exist, so check those yourself.
- **Before a lesson saves anything private**, such as a device backup, credentials or keys, prove git ignores it: `git check-ignore -v PATH`.
- **Don't run a lesson for the person** or answer its prompts. Test with `--dry-run` and `check`. Never write that something was tested on hardware; only the person holding it can say that.
- **Don't run `do-nothing readme --force` here.** It replaces the incubator's README.
- **Web pages are optional.** `page` and `pages` also build an `index.html` at the repo root, so ask before adding the first one. Never edit a built `index.html` by hand.
- **Don't edit `do-nothing/`** unless asked. It's a copy of the [do-nothing scripting template](https://github.com/abuxton/do-nothing-scripting-template), and updating replaces the folder. If you do change it, run `./do-nothing/tests/run.sh`.
- **When an idea with lessons graduates**, it needs its own copy of the tool: `./do-nothing/do-nothing install PATH-TO-NEW-REPO`. Then run `check` there, and fix any `ideas/<name>/` paths.

## Checks

There is no repo-wide test suite, and no CI runs: GitHub ignores workflow files inside `ideas/`. Run what covers your change and report the result.

| Changed | Run from the repo root |
|---|---|
| Any lesson | `./do-nothing/do-nothing check` |
| `do-nothing/` itself | `./do-nothing/tests/run.sh` |
| `ideas/my-social-meter/firmware/` | `make -C ideas/my-social-meter/firmware/host test` |

Shell scripts must work in bash 3.2, which is what macOS has.

## Commits and pull requests

- Commit or push only when asked, on a branch. Pull requests go to `main`, one idea each.
- Say what changed and why. Name the idea in the subject.
- Never commit secrets, backups of devices, or recordings of people.
