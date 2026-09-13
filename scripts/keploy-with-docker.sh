#!/usr/bin/env bash
set -euo pipefail
if [[ -S "${HOME}/.colima/default/docker.sock" && -z "${DOCKER_HOST:-}" ]]; then
  export DOCKER_HOST="unix://${HOME}/.colima/default/docker.sock"
fi
export PATH="/opt/homebrew/bin:${HOME}/.keploy/bin:${PATH:-/usr/bin:/bin}"
if ! command -v keploy >/dev/null 2>&1; then
  echo "Install Keploy CLI: https://keploy.io/docs/concepts/installation/" >&2
  exit 1
fi
docker network create keploy-network >/dev/null 2>&1 || true
mode="${1:-}"
shift || true
case "$mode" in
  record)
    exec keploy record -c "docker compose up --build" --container-name setup-slam --network-name keploy-network --buildDelay 60 "$@"
    ;;
  test)
    exec keploy test -c "docker compose up --build" --container-name setup-slam --network-name keploy-network --buildDelay 60 --delay 10 "$@"
    ;;
  *)
    echo "usage: $0 record|test" >&2
    exit 1
    ;;
esac
