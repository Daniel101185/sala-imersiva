#!/usr/bin/env bash
# Baixa os personagens 3D usados na sala (modelos de exemplo do three.js).
set -euo pipefail
cd "$(dirname "$0")/../public/models"
BASE=https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/models/gltf
for f in Soldier.glb Xbot.glb Michelle.glb RobotExpressive/RobotExpressive.glb; do
  n=$(basename "$f")
  [ -s "$n" ] || curl -fsSL -o "$n" "$BASE/$f"
  echo "ok $n"
done
