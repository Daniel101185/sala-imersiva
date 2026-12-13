#!/usr/bin/env bash
# Os personagens 3D (CC0, de Quaternius) já vêm no repositório, em public/models/pessoas e public/models/robos.
# Este script só apaga os personagens antigos do Mixamo, que versões anteriores baixavam.
set -euo pipefail
cd "$(dirname "$0")/../public/models"
rm -f Soldier.glb Xbot.glb Michelle.glb RobotExpressive.glb
echo "ok personagens"
