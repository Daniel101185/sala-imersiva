#!/usr/bin/env bash
# Atualiza a Sala Imersiva para a versão mais recente do repositório.
set -euo pipefail
cd /opt/sala-imersiva
git pull -q
bash scripts/baixar-modelos.sh >/dev/null
docker compose up -d --build
echo "Sala atualizada."
