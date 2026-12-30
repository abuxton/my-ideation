#!/usr/bin/env bash
# Start the lab with everything it doesn't need switched off.
# Run it from the my-mystery-miner folder.
set -eu

[ -f backup/miner-backup.bin ] || { echo "No backup yet. Do lesson 1 first." >&2; exit 1; }

# Throw away an old lab, if there is one.
docker rm -f miner-lab >/dev/null 2>&1 || true

options=(
  --name miner-lab
  --network none                        # no internet, and no home network
  --read-only                           # its own files can't be changed
  --user 1000:1000                      # not the administrator
  --cap-drop ALL                        # no special powers
  --security-opt no-new-privileges      # and no way to gain any
  --memory 1g --pids-limit 100          # can't hog your Mac
  # The one folder it can write to. It's in memory, and nothing in it can be run.
  --tmpfs "/work:rw,noexec,nosuid,nodev,size=64m,uid=1000,gid=1000"
  # The two folders it can see, both read-only.
  --mount "type=bind,source=$PWD/backup,target=/backup,readonly"
  --mount "type=bind,source=$PWD/lessons,target=/lessons,readonly"
)
docker run --detach --init "${options[@]}" miner-lab >/dev/null
echo "The lab is running."
