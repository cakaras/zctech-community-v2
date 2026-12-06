#!/usr/bin/env bash
# Nyalakan Docker dengan data-root di loop image KHUSUS project zctech-community
# (cara yang sama dengan artex, tetapi image-nya terpisah: data artex tidak tersentuh).
# Supaya image/volume Docker tidak memakan partisi root. Tidak mengubah fstab / daemon.json.
# Pakai:  sudo scripts/docker-loop/up.sh
set -euo pipefail

IMG=/media/cakaras/zctech-docker.img
ARTEX_IMG=/media/cakaras/docker.img
MNT=/mnt/docker-ext4     # sama dengan data-root di /etc/docker/daemon.json

[ "$(id -u)" -eq 0 ] || { echo "Jalankan dengan sudo."; exit 1; }
mountpoint -q /media/cakaras || { echo "ERROR: /media/cakaras belum ter-mount."; exit 1; }
[ -f "$IMG" ] || { echo "ERROR: $IMG tidak ditemukan (buat: truncate -s 20G $IMG && mkfs.ext4 -F -L zctech-docker $IMG)."; exit 1; }

# Jangan menumpuk mount: kalau image artex sedang aktif di $MNT, minta dimatikan dulu.
if losetup -j "$ARTEX_IMG" 2>/dev/null | grep -q loop; then
  echo "ERROR: image artex ($ARTEX_IMG) sedang di-mount. Jalankan dulu: sudo /media/cakaras/artex/docker-down.sh"
  exit 1
fi

# Stop docker supaya tidak menulis ke / saat image belum ter-mount
systemctl stop docker docker.socket 2>/dev/null || true

mkdir -p "$MNT"
if ! mountpoint -q "$MNT"; then
  mount -o loop,defaults "$IMG" "$MNT"
fi

# Pastikan yang ter-mount memang loop milik image ini, bukan partisi root
SRC=$(findmnt -no SOURCE "$MNT")
case "$SRC" in
  /dev/loop*) ;;
  *) echo "ERROR: $MNT bukan loop device ($SRC). Docker tidak dijalankan."; exit 1 ;;
esac
losetup -j "$IMG" | grep -q "$SRC" || { echo "ERROR: loop $SRC bukan milik $IMG. Docker tidak dijalankan."; exit 1; }
echo "OK: $MNT <- $SRC <- $IMG"

systemctl start docker
docker info --format 'Docker Root Dir: {{.DockerRootDir}}'
df -h "$MNT" | tail -1
