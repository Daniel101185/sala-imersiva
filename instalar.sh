#!/usr/bin/env bash
# Instalação da Sala Imersiva num servidor Ubuntu novo.
# Uso: curl -fsSL https://raw.githubusercontent.com/Daniel101185/sala-imersiva/main/instalar.sh | sudo bash
set -euo pipefail
REPO="${REPO:-https://github.com/Daniel101185/sala-imersiva.git}"
DIR=/opt/sala-imersiva
[ "$(id -u)" = 0 ] || { echo "Rode como administrador: sudo bash instalar.sh"; exit 1; }

echo; echo "== 1/5 Instalando programas básicos (pode levar alguns minutos)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y >/dev/null
apt-get install -y git curl ufw dnsutils >/dev/null
command -v docker >/dev/null || curl -fsSL https://get.docker.com | sh >/dev/null

echo "== 2/5 Baixando a Sala Imersiva"
if [ -d "$DIR/.git" ]; then git -C "$DIR" pull -q; else git clone -q "$REPO" "$DIR"; fi
cd "$DIR"

echo "== 3/5 Configuração"
if [ ! -f .env ]; then
  read -rp "Endereço da sala, sem https (ex.: sala.seudominio.com.br): " DOMINIO </dev/tty
  while :; do
    read -rsp "Crie a senha do professor (mínimo 8 caracteres, sem o símbolo \$): " S </dev/tty; echo
    if [ ${#S} -lt 8 ]; then echo "Senha curta demais."; continue; fi
    case "$S" in *'$'*) echo "Não use o símbolo \$."; continue;; esac
    read -rsp "Repita a senha: " S2 </dev/tty; echo
    [ "$S" = "$S2" ] && break; echo "As senhas não conferem."
  done
  printf 'DOMINIO=%s\nSENHA_PROFESSOR=%s\n' "$DOMINIO" "$S" > .env
  chmod 600 .env
fi
DOMINIO=$(grep '^DOMINIO=' .env | cut -d= -f2-)
IP_SERVIDOR=$(curl -fsS https://api.ipify.org || true)
IP_DOMINIO=$(dig +short "$DOMINIO" A | tail -1 || true)
if [ -n "$IP_SERVIDOR" ] && [ "$IP_SERVIDOR" != "$IP_DOMINIO" ]; then
  echo "ATENÇÃO: $DOMINIO aponta para '${IP_DOMINIO:-nada}', mas este servidor é $IP_SERVIDOR."
  echo "Crie no painel do domínio um registro do tipo A apontando para $IP_SERVIDOR."
  echo "A sala vai funcionar sozinha quando o domínio passar a apontar para cá (pode levar até 1 hora)."
fi

echo "== 4/5 Personagens 3D"
bash scripts/baixar-modelos.sh >/dev/null

echo "== 5/5 Ligando a sala"
ufw allow OpenSSH >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; ufw allow 443/udp >/dev/null; ufw --force enable >/dev/null
docker compose up -d --build

cat > /etc/cron.daily/sala-imersiva-backup <<'B'
#!/bin/sh
mkdir -p /opt/backups-sala
tar czf "/opt/backups-sala/sala-$(date +%F).tar.gz" -C /opt/sala-imersiva dados .env
find /opt/backups-sala -name 'sala-*.tar.gz' -mtime +14 -delete
B
chmod +x /etc/cron.daily/sala-imersiva-backup

echo
echo "Pronto. Sala:              https://$DOMINIO"
echo "Painel do professor:       https://$DOMINIO/professor"
echo "Cópia de segurança diária: /opt/backups-sala (últimos 14 dias)"
