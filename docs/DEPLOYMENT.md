# Production Deployment & Disaster Recovery — Ruha Aura

## 1. System Architecture & Topology

Ruha Aura runs as a decoupled multi-daemon process managed by PM2:

```
                  ┌──────────────────────┐
                  │ Nginx Reverse Proxy  │
                  │   (SSL / TLS 1.3)    │
                  └──────────┬───────────┘
                             │
            ┌────────────────┴────────────────┐
            ▼                                 ▼
┌────────────────────────┐       ┌────────────────────────┐
│ ruha-aura-web          │       │ ruha-aura-worker       │
│ (Next.js SSR & API)    │       │ (Durable Outbox Loop)  │
│ - Port 3000            │       │ - Reservation Expiry   │
│ - PM2 Cluster Mode     │       │ - Crash Recovery CTE   │
│ - Max Memory: 1GB      │       │ - WhatsApp Cloud API   │
└───────────┬────────────┘       └────────────┬───────────┘
            │                                 │
            └────────────────┬────────────────┘
                             │
                             ▼
              ┌───────────────────────────────┐
              │ PostgreSQL 16 (Relational DB) │
              │ - Trigger A (Cumulative Ret)  │
              │ - Trigger B (Cumulative Ref)  │
              │ - Non-negative stock checks   │
              └───────────────────────────────┘
```

---

## 2. Production Environment Variables

Ensure the following variables are strictly populated in production:

```ini
# Database & Pool
DATABASE_URL="postgresql://user:password@localhost:5432/ruha_aura_prod?connection_limit=20"

# Auth.js (NextAuth v5)
AUTH_SECRET="your-32-byte-hex-random-secret"
NEXTAUTH_URL="https://ruhaaura.com"

# Payment Gateways (Razorpay / Cashfree / PhonePe)
RAZORPAY_KEY_ID="rzp_live_..."
RAZORPAY_KEY_SECRET="..."
RAZORPAY_WEBHOOK_SECRET="..."

# WhatsApp Cloud API (Meta)
WHATSAPP_PHONE_NUMBER_ID="..."
WHATSAPP_ACCESS_TOKEN="..."
WHATSAPP_WEBHOOK_VERIFY_TOKEN="..."

# Backups
BACKUP_ENCRYPTION_KEY="strong-passphrase-for-aes-256-backup-encryption"

# Initial Seed Credentials (Used once during initial provision)
SEED_OWNER_EMAIL="owner@ruhaaura.com"
SEED_OWNER_PASSWORD="ComplexPassword!2026"
```

---

## 3. Automated Daily Encrypted Backups

Automated via cron at 03:00 AM daily:

```bash
# /etc/cron.d/ruha-aura-backup
0 3 * * * nodejs /Users/mohamedrawlla/Downloads/ruha-aura/scripts/backup-db.sh >> /var/log/ruha-aura/backup.log 2>&1
```

---

## 4. Realistic Disaster Recovery & Database Rollback Runbook

> [!WARNING]
> Database rollbacks involving destructive schema changes or data corruption cannot guarantee zero downtime. To guarantee relational consistency and prevent double-spending or out-of-sync physical stock, execute the following maintenance protocol:

### Step 1: Drain Traffic & Announce Maintenance Window
1. Enable maintenance page on Nginx:
   ```bash
   sudo cp /etc/nginx/maintenance.html /var/www/html/index.html
   sudo systemctl reload nginx
   ```
2. Stop background outbox workers immediately to halt job execution:
   ```bash
   pm2 stop ruha-aura-worker
   ```

### Step 2: Stop Web Service & Inspect Restoration Target
1. Stop web process:
   ```bash
   pm2 stop ruha-aura-web
   ```
2. Identify backup file to restore:
   ```bash
   ls -lat /var/backups/ruha-aura/
   ```

### Step 3: Decrypt Backup Snapshot (If Encrypted)
```bash
openssl enc -d -aes-256-cbc -pbkdf2 \
  -in /var/backups/ruha-aura/ruha_aura_backup_20261112_030000.dump.enc \
  -out /tmp/restore_target.dump \
  -pass pass:"$BACKUP_ENCRYPTION_KEY"
```

### Step 4: Drop Corrupted State & Execute pg_restore
```bash
# Drop and recreate database
dropdb -h localhost -U postgres ruha_aura_prod
createdb -h localhost -U postgres ruha_aura_prod

# Restore database snapshot with triggers and constraints
pg_restore -h localhost -U postgres -d ruha_aura_prod -v /tmp/restore_target.dump

# Securely wipe decrypted temporary file
shred -u /tmp/restore_target.dump
```

### Step 5: Verify Relational Integrity & Migration State
```bash
cd /Users/mohamedrawlla/Downloads/ruha-aura
npx prisma migrate status
```

### Step 6: Restart Application Daemons & Disable Maintenance
```bash
pm2 restart ecosystem.config.js
sudo rm /var/www/html/index.html
sudo systemctl reload nginx
```

