#!/bin/sh
set -e

if [ "$(id -u)" != "0" ]; then
    exec "$@"
fi

PUID="${PUID:-1000}"
PGID="${PGID:-1000}"

if ! find "$CONFIG_DIR" \( ! -user "$PUID" -o ! -group "$PGID" \) -exec chown -h "$PUID:$PGID" {} + 2>/dev/null; then
    echo "affiche: cannot hand $CONFIG_DIR to $PUID:$PGID, staying root" >&2
    exec "$@"
fi

exec setpriv --reuid="$PUID" --regid="$PGID" --clear-groups -- "$@"
