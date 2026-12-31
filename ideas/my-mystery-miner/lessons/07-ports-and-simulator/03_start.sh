#!/usr/bin/env bash
# Start Velxio, the open-source simulator, for this computer only.
set -eu

# The exact copy we tested, from its author's Docker Hub page.
image=davidmonterocrespo/velxio:master@sha256:bd5cdb147123dffc82bbd6cc0c7598de3fc01615054a967ecf93a48c3d2bc1e9

# Throw away an old one, if there is one.
docker rm -f velxio >/dev/null 2>&1 || true

options=(
  --name velxio
  --publish 127.0.0.1:3080:80           # only this computer can open it
  --dns 127.0.0.1                       # it can't look up internet addresses
  --env VELXIO_NEWS=off                 # and doesn't try to fetch its news
  --security-opt no-new-privileges      # can't gain extra powers
  --memory 3g --pids-limit 500          # can't hog your Mac
)
docker run --detach "${options[@]}" "$image" >/dev/null

echo "Starting. This takes up to a minute."
for _ in {1..60}; do
  if curl --silent --fail --noproxy 127.0.0.1 --output /dev/null http://127.0.0.1:3080/; then
    echo "Velxio is ready: http://localhost:3080/editor"
    exit 0
  fi
  sleep 2
done
echo "It didn't start. See why with: docker logs velxio" >&2
exit 1
