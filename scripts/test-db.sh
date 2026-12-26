#!/bin/sh
# Database tests, against the local Supabase only (start it with "supabase start").
set -e
vars=$(supabase status -o env 2>/dev/null) || { echo "Local Supabase is not running."; exit 1; }
get() { printf '%s\n' "$vars" | sed -n "s/^$1=\"\(.*\)\"$/\1/p"; }
TEST_SUPABASE_URL=$(get API_URL) TEST_SUPABASE_ANON_KEY=$(get ANON_KEY) \
  TEST_SUPABASE_SERVICE_KEY=$(get SERVICE_ROLE_KEY) exec npx vitest run --config tests/vitest.config.mts --dir tests
