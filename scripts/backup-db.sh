#!/usr/bin/env bash

# Ruha Aura — Automated PostgreSQL Database Backup Script with AES-256 Encryption
# Usage: ./scripts/backup-db.sh

set -e

BACKUP_DIR="${BACKUP_DIR:-/var/backups/ruha-aura}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
RAW_BACKUP_FILE="${BACKUP_DIR}/ruha_aura_backup_${TIMESTAMP}.dump"
ENCRYPTED_BACKUP_FILE="${RAW_BACKUP_FILE}.enc"

mkdir -p "${BACKUP_DIR}"

echo "📦 Starting Ruha Aura Database Backup at ${TIMESTAMP}..."

if [ -z "${DATABASE_URL}" ]; then
  echo "⚠️ DATABASE_URL not set, falling back to local postgres connection"
  pg_dump -Fc -h localhost -U postgres ruha_aura_db > "${RAW_BACKUP_FILE}"
else
  pg_dump -Fc "${DATABASE_URL}" > "${RAW_BACKUP_FILE}"
fi

# If BACKUP_ENCRYPTION_KEY is configured, encrypt using AES-256-CBC
if [ -n "${BACKUP_ENCRYPTION_KEY}" ]; then
  echo "🔒 Encrypting database snapshot with AES-256-CBC..."
  openssl enc -aes-256-cbc -salt -pbkdf2 \
    -in "${RAW_BACKUP_FILE}" \
    -out "${ENCRYPTED_BACKUP_FILE}" \
    -pass pass:"${BACKUP_ENCRYPTION_KEY}"
  rm -f "${RAW_BACKUP_FILE}"
  FINAL_FILE="${ENCRYPTED_BACKUP_FILE}"
else
  FINAL_FILE="${RAW_BACKUP_FILE}"
fi

echo "✅ Backup completed successfully: ${FINAL_FILE}"

# Retention Cleanup: Delete backups older than 14 days
echo "🧹 Cleaning up backups older than 14 days..."
find "${BACKUP_DIR}" -type f -name "ruha_aura_backup_*" -mtime +14 -exec rm -f {} \;

echo "✨ Ruha Aura Backup & Retention Completed!"
