#!/bin/sh
# Amplify console variables are not visible to Next.js route handlers at run time, so the build writes them to .env.production.
# "$" in USERS (scrypt$salt$key) is escaped because Next expands $NAME inside env files.
[ -n "$SESSION_SECRET" ] && printf 'SESSION_SECRET=%s\n' "$SESSION_SECRET" >> .env.production
[ -n "$USERS" ] && printf "USERS='%s'\n" "$(printf '%s' "$USERS" | sed 's/[$]/\\$/g')" >> .env.production
exit 0
