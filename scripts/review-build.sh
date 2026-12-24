#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export NEXT_TELEMETRY_DISABLED=1
VD_REVIEW=1 npm run build
mkdir -p review-build
archive="$PWD/review-build/VocalDNA-device-review.zip"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp -R apps/web/out "$stage/site"
cp docs/DEVICE_CHECKLIST.md "$stage/"
git rev-parse HEAD > "$stage/REVISION"
(cd "$stage" && zip -q -r review.zip site DEVICE_CHECKLIST.md REVISION)
mv "$stage/review.zip" "$archive"
shasum -a 256 "$archive"
# Restore next start and Playwright's production server.
npm run build
