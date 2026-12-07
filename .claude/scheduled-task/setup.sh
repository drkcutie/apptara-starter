#!/bin/bash
set -euo pipefail

node_version=26.13.0
node_folder="/opt/node-v${node_version}-linux-x64"

if [ ! -x "${node_folder}/bin/node" ]; then
  curl -fsSL "https://nodejs.org/dist/v${node_version}/node-v${node_version}-linux-x64.tar.xz" | tar -xJ -C /opt
fi
ln -sf "${node_folder}/bin/node" /usr/local/bin/node
"${node_folder}/bin/npm" install --global --prefix "${node_folder}" pnpm@12.18.0
ln -sf "${node_folder}/bin/pnpm" /usr/local/bin/pnpm

rustup toolchain install 1.99.1 --profile minimal --component rustfmt --component clippy || true
