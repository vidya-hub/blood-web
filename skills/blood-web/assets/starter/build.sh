#!/bin/sh
# Builds dist/ from Blood and the web host.
set -eu
cd "$(dirname "$0")"
PATH="$HOME/.blood/bin:$PATH"
command -v blood >/dev/null || { echo "Blood is not installed: see https://blood-lang.org/"; exit 1; }
mkdir -p dist
(cd app && blood check . && blood build app --cdylib --target wasm32-unknown-unknown -o ../dist/app.wasm)
# One version for every part, so a browser never pairs an old script with a new module.
v=$(cat dist/app.wasm main.js index.html | shasum -a 256 | cut -c1-10)
sed "s/main\.js/main.js?v=$v/" index.html > dist/index.html
sed "s/app\.wasm/app.wasm?v=$v/" main.js > dist/main.js
echo "built dist/ ($v)"
