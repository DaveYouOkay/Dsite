#!/usr/bin/env bash
# Builds the WFC Lab's WebAssembly module into apps/web/src/wasm/wfc/ (generated, git-ignored).
# Needs: Rust with the wasm32-unknown-unknown target, and wasm-bindgen-cli at the SAME version
# as the wasm-bindgen crate in crates/wfc-wasm/Cargo.toml:
#   rustup target add wasm32-unknown-unknown
#   cargo install wasm-bindgen-cli --version 0.2.130 --locked
set -euo pipefail
cd "$(dirname "$0")/.."

OUT=apps/web/src/wasm/wfc
cargo build -p wfc-wasm --release --target wasm32-unknown-unknown
wasm-bindgen target/wasm32-unknown-unknown/release/wfc_wasm.wasm \
  --out-dir "$OUT" --target web --no-typescript --omit-default-module-path \
  --remove-name-section --remove-producers-section
# The site loads it through import.meta.glob, so it still builds (Lab disabled) without it.
echo "✓ $(du -h "$OUT/wfc_wasm_bg.wasm" | cut -f1) → $OUT"
