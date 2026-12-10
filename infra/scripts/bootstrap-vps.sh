#!/usr/bin/env bash
# One-time setup of a fresh OVH VPS (Debian 13). Run as root, or with sudo from the default "debian" user:
#   scp infra/scripts/bootstrap-vps.sh debian@<VPS_IP>:
#   ssh debian@<VPS_IP> 'sudo bash bootstrap-vps.sh'
#
# What it does: updates, Docker (official repo), "deploy" user with your SSH key,
# SSH hardening (keys only, no root), ufw firewall, fail2ban, automatic security updates,
# shared "proxy" Docker network, /opt/dsite.
set -euo pipefail

[[ $EUID -eq 0 ]] || { echo "Run as root (sudo)." >&2; exit 1; }
DEPLOY_USER=deploy
SOURCE_USER="${SUDO_USER:-root}"
SOURCE_KEYS="$(getent passwd "$SOURCE_USER" | cut -d: -f6)/.ssh/authorized_keys"
[[ -s "$SOURCE_KEYS" ]] || { echo "No SSH key found in $SOURCE_KEYS. Add yours first, or you'll be locked out." >&2; exit 1; }

echo "▸ System update"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get upgrade -yq
apt-get install -yq ca-certificates curl gnupg ufw fail2ban unattended-upgrades rsync

echo "▸ Docker (official repository)"
if ! command -v docker >/dev/null; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  . /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian $VERSION_CODENAME stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -q
  apt-get install -yq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
cat > /etc/docker/daemon.json <<'JSON'
{ "log-driver": "json-file", "log-opts": { "max-size": "10m", "max-file": "3" }, "live-restore": true }
JSON
systemctl restart docker

echo "▸ Deploy user"
id "$DEPLOY_USER" >/dev/null 2>&1 || adduser --disabled-password --gecos "" "$DEPLOY_USER"
usermod -aG docker "$DEPLOY_USER"
install -d -m 700 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh"
install -m 600 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$SOURCE_KEYS" "/home/$DEPLOY_USER/.ssh/authorized_keys"

echo "▸ SSH hardening"
cat > /etc/ssh/sshd_config.d/99-hardening.conf <<'CONF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
X11Forwarding no
MaxAuthTries 3
CONF
sshd -t && systemctl reload ssh

echo "▸ Firewall"
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

echo "▸ fail2ban (SSH, systemd journal backend)"
cat > /etc/fail2ban/jail.d/sshd.local <<'CONF'
[sshd]
enabled = true
backend = systemd
maxretry = 5
bantime = 1h
CONF
systemctl enable --now fail2ban
systemctl restart fail2ban

echo "▸ Automatic security updates"
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "▸ Docker network + folders"
docker network inspect proxy >/dev/null 2>&1 || docker network create proxy
install -d -o "$DEPLOY_USER" -g "$DEPLOY_USER" /opt/dsite /opt/dsite/infra

echo
echo "✓ Done. Next steps:"
echo "  1. In a NEW terminal, check you can log in:  ssh $DEPLOY_USER@<VPS_IP>"
echo "  2. Follow docs/RUNBOOK.md › First deploy"
