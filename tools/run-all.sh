#!/usr/bin/env sh
# Runs every command-line check against the site in the repository root.
# Usage (from the repository root): sh tools/run-all.sh
set -e
node tools/validate.js .
node tools/initcheck.js .
node tools/trycheck.js . all
for plans in tools/plans_*.js; do node tools/labcheck.js . "$plans"; done
node tools/chalcheck.js .
node tools/simcheck.js .
node tools/audit.js . --gate > /dev/null
node tools/depthcheck.js . --strict netplus > /dev/null
echo "All checks passed."
