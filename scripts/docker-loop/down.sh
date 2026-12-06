#!/usr/bin/env bash
# Matikan Docker & lepas loop image project zctech-community. Jalankan sebelum shutdown/ganti project.
# Pakai:  sudo scripts/docker-loop/down.sh
set -uo pipefail
IMG=/media/cakaras/zctech-docker.img
MNT=/mnt/docker-ext4
[ "$(id -u)" -eq 0 ] || { echo "Jalankan dengan sudo."; exit 1; }
systemctl stop docker docker.socket
if mountpoint -q "$MNT"; then
  losetup -j "$IMG" | grep -q "$(findmnt -no SOURCE "$MNT")" || { echo "PERINGATAN: yang ter-mount di $MNT bukan image zctech; tidak di-unmount."; exit 1; }
  umount "$MNT"
fi
echo "Docker berhenti, image zctech di-unmount. Aman untuk shutdown."
