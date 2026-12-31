# AGENTS.md

This repo is an incubator: many small, unrelated ideas, each in its own folder under `ideas/`. The [README](README.md) says how ideas are added and graduate; [CONTRIBUTING.md](CONTRIBUTING.md) says how changes are made. **The repo is public**, so treat every commit as published.

## Layout

| Path | What it is |
|---|---|
| `ideas/<name>/` | One idea, with its own README, language, dependencies and `.gitignore` |
| `ideas/_template/` | The starting point for a new idea |
| `do-nothing/` | The shared tool for writing do-nothing lessons |
| `index.html` | Links to the ideas that have web pages. Written by hand |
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
ln -s ../../do-nothing ideas/my-idea/do-nothing    # once for each idea with lessons
./ideas/my-idea/do-nothing/do-nothing new scripting lessons/01-first "My first lesson"
./do-nothing/do-nothing list       # every lesson in the repo
./do-nothing/do-nothing check      # check them all; runs none of their commands
./ideas/my-idea/lessons/01-first/teach.sh --dry-run    # read it as the learner will
```

- **Lessons live in `ideas/<name>/lessons/NN-name/`**, not in a `lessons/` folder at the top. List them in the idea's README, not the root one.
- **Give an idea with lessons a link to the tool:** `ln -s ../../do-nothing ideas/my-idea/do-nothing`. The idea is then its own project. Its lessons run from its folder, so what they create stays where its `.gitignore` applies, and `./do-nothing/do-nothing` works there too. Without the link, lessons run from the repo root.
- **Before a lesson saves anything private**, such as a device backup, credentials or keys, prove git ignores it: `git check-ignore -v PATH`.
- **Don't run a lesson for the person** or answer its prompts. Test with `--dry-run` and `check`. Never write that something was tested on hardware; only the person holding it can say that.
- **Don't run `do-nothing readme --force` here.** It replaces the incubator's README.
- **Web pages are optional.** Run `page` and `pages` from the idea's folder. They build a page for each lesson and the idea's `index.html`, so never edit those by hand. The root `index.html` is the exception: it's written by hand, and gets a card for each idea that has its own.
- **Don't edit `do-nothing/`** unless asked. It's a copy of the [do-nothing scripting template](https://github.com/abuxton/do-nothing-scripting-template), and updating replaces the folder. Ours has one addition the template lacks, support for projects inside a project (`project_of` and `build_pages`), so don't lose it in an update. If you do change it, run `./do-nothing/tests/run.sh`.
- **When an idea with lessons graduates**, delete its `do-nothing` link in the new repo, then give it a real copy: `./do-nothing/do-nothing install PATH-TO-NEW-REPO`. Run `check` there.

## Checks

There is no repo-wide test suite, and no CI runs: GitHub ignores workflow files inside `ideas/`. Run what covers your change and report the result.

| Changed | Run from the repo root |
|---|---|
| Any lesson | `./ideas/<name>/do-nothing/do-nothing check`. From the root, `check` covers every idea but can't spot a missing numbered script |
| `do-nothing/` itself | `./do-nothing/tests/run.sh` |
| `ideas/my-social-meter/firmware/` | `make -C ideas/my-social-meter/firmware/host test` |

Shell scripts must work in bash 3.2, which is what macOS has.

## Commits and pull requests

- Commit or push only when asked, on a branch. Pull requests go to `main`, one idea each.
- Say what changed and why. Name the idea in the subject.
- Never commit secrets, backups of devices, or recordings of people.
