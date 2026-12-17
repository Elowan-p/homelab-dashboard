#!/bin/bash
# homelab-remount : seule commande que la clé SSH du dashboard peut lancer.
#
# À copier sur l'hôte Proxmox dans /usr/local/sbin/homelab-remount (chmod 755),
# puis à imposer dans /root/.ssh/authorized_keys :
#   command="/usr/local/sbin/homelab-remount",restrict,from="IP_DU_BACKEND" ssh-ed25519 AAAA… homelab-dashboard
#
# Le dashboard envoie le point de montage à remonter (ex. /mnt/storex) ; SSH le
# place dans SSH_ORIGINAL_COMMAND au lieu de l'exécuter. Le script ne monte que
# des points de montage déclarés dans /etc/fstab, et rien d'autre.
#
# Codes de sortie : 0 monté (ou déjà monté), 2 chemin refusé, 3 absent de
# /etc/fstab, 4 toujours pas monté après mount ; sinon celui de mount.
set -euo pipefail

target="${SSH_ORIGINAL_COMMAND:-}"
log() { logger -t homelab-remount -- "$*" 2>/dev/null || true; }

if [[ ! "$target" =~ ^/[A-Za-z0-9._/-]+$ || "$target" == *..* ]]; then
	log "refusé : ${target:-(vide)}"
	echo "Chemin refusé : ${target:-(vide)}" >&2
	exit 2
fi

if ! findmnt --fstab --noheadings --mountpoint "$target" >/dev/null; then
	log "refusé, absent de /etc/fstab : $target"
	echo "$target n'est pas déclaré dans /etc/fstab" >&2
	exit 3
fi

if mountpoint -q "$target"; then
	echo "$target est déjà monté"
	exit 0
fi

log "montage de $target"
mount "$target"

if ! mountpoint -q "$target"; then
	echo "mount n'a pas échoué, mais $target n'est toujours pas monté" >&2
	exit 4
fi
log "$target monté"
echo "$target monté"
