# Deployment Guide — Oracle Cloud Free Tier (FastAPI + Next.js)

This document describes how to deploy the Alder Urban Development site on
Oracle Cloud Free Tier with both the FastAPI backend and Next.js frontend
running on a single VM instance.

## Architecture

```
Internet
  │
  ▼
OCI VCN Security List (ports 22, 80, 443)
  │
  ▼
Nginx (reverse proxy, port 80/443)
  ├── /api/v1/*  →  FastAPI (Uvicorn, 127.0.0.1:8000)
  ├── /api/revalidate  →  Next.js (port 3000)
  └── /*         →  Next.js (port 3000)
```

- **OS**: Oracle Linux, Ubuntu, or similar
- **VM shape**: Ampere A1 (Always Free, up to 4 × 24 OCPU + 132 GB RAM)
- **Database**: Oracle Autonomous Database (Always Free) OR local PostgreSQL on VM
- **Storage**: VM block storage (200 GB free) for media uploads

## Prerequisites on Oracle Cloud

### 1. Create a VM instance

In the Oracle Cloud Console:

1. **Compute → Instances → Create Instance**
2. **Shape**: Ampere A1 Flex (1–4 OCPUs, up to 32 GB RAM — all free)
3. **Image**: Oracle Linux 9 or Ubuntu 22.04 LTS
4. **SSH keys**: Add your public SSH key
5. **Network**: Select a VCN with public subnet

### 2. Configure Security List (VCN)

In **Networking → Virtual Cloud Networks → [your VCN] → Security Lists**, add
ingress rules:

| Protocol | Source Port | Destination Port | Source CIDR | Description |
|----------|-------------|------------------|-------------|-------------|
| TCP | 22 | 22 | 0.0.0.0/0 | SSH |
| TCP | 80 | 80 | 0.0.0.0/0 | HTTP |
| TCP | 443 | 443 | 0.0.0.0/0 | HTTPS |

### 3. DNS

Point your domain's A record to the VM's public IP address. Oracle Cloud also
provides a default instance hostname (e.g., `instance-20261220-1234.vcn...`) if
you don't have a custom domain yet.

## Deployment Steps

### On your local machine

```bash
# Ensure you're on the main branch
git checkout main
git pull origin main
```

### On the Oracle Cloud VM

SSH into the VM as `ubuntu` or `oracle` (default user depends on image), then:

```bash
# Clone the repo
git clone https://github.com/your-org/alder-urban-development.git /var/www/alder
cd /var/www/alder

# Make deploy script executable and run it
chmod +x deploy/deploy.sh
./deploy/deploy.sh
```

The script will:
1. Create the `alder` system user
2. Install Python dependencies in a venv
3. Install Node.js dependencies and build Next.js
4. Initialize the database
5. Install systemd units for both services
6. Install Nginx reverse proxy config
7. Start all services

### After first deploy

1. **Edit environment variables**:
   ```bash
   sudo nano /var/www/alder/.env
   ```
   Set `JWT_SECRET`, `REVALIDATE_SECRET`, `DATABASE_URL` to real values.

2. **Restart FastAPI**:
   ```bash
   sudo systemctl restart alder-api
   ```

3. **Obtain SSL certificate**:
   ```bash
   sudo apt install certbot python3-certbot-nginx  # Ubuntu
   # or
   sudo dnf install certbot python3-certbot-nginx  # Oracle Linux
   sudo certbot --nginx -d your-domain.com -d www.your-domain.com
   ```

4. **Open Oracle Cloud firewall** (already done in step 2 above — ports 80/443).

## Managing Services

```bash
# Check status
sudo systemctl status alder-api
sudo systemctl status alder-web
sudo systemctl status nginx

# View logs
sudo journalctl -u alder-api -f
sudo journalctl -u alder-web -f

# Restart after code changes
sudo systemctl restart alder-api
sudo systemctl restart alder-web

# Reload Nginx after config changes
sudo nginx -t && sudo systemctl reload nginx
```

## Database Options

### Option A: Oracle Autonomous Database (Always Free, Recommended)

1. **Database → Autonomous Database → Create**
2. Choose **Always Free**, **Transaction Processing**, **CPU count: 1**, **Storage: 20 GB**
3. Download the client credentials (wallet .zip)
4. Set `DATABASE_URL` in `.env`:
   ```
   DATABASE_URL=postgresql+psycopg://admin:password@your-adb-tns:1521/your_tpdb_high?sslmode=require
   ```
   You may need the Oracle Instant Client and `sqlnet.ora` configured.

### Option B: Local PostgreSQL on VM

```bash
# Ubuntu
sudo apt install postgresql postgresql-contrib
sudo -u postgres createdb alder_cms
sudo -u postgres createuser --interactive alder
sudo -u postgres psql -c "ALTER USER alder WITH PASSWORD 'your-password';"

# Set DATABASE_URL in .env:
DATABASE_URL=postgresql+psycopg://alder:your-password@localhost:5432/alder_cms
```

## Media Uploads

Uploaded files go to `/var/www/alder/public/media/` on the VM. Nginx serves them
directly at `/media/*`. The 200 GB block storage is more than enough for
images and video.

### Moving media to block storage (if VM root disk is small)

```bash
sudo mkdir -p /mnt/blockstorage/alder-media
sudo ln -s /mnt/blockstorage/alder-media /var/www/alder/public/media
sudo chown -R alder:alder /mnt/blockstorage/alder-media
```

## Backups

Oracle Cloud Free Tier includes block storage volume backups. Create a manual
backup or schedule automatic backups in the Console:

**Storage → Block Volumes → [your volume] → Create Backup**

For the database, use Autonomous Database's built-in automatic backups (free
tier includes 7 days of point-in-time recovery).

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `502 Bad Gateway` on `/api/v1/*` | Check `sudo systemctl status alder-api` — FastAPI may not be running |
| `502 Bad Gateway` on `/` | Check `sudo systemctl status alder-web` — Next.js may not be running |
| Site loads but images missing | Check `sudo nginx -t` and media directory permissions |
| Login cookie not set | Ensure `COOKIE_SECURE=true` and site is served over HTTPS |
| Upload fails | Check `MAX_UPLOAD_BYTES` and disk space (`df -h`) |

## Updating the Site

```bash
cd /var/www/alder
git pull origin main
cd backend && source .venv/bin/activate && pip install -r requirements.txt && deactivate
cd /var/www/alder && npm ci --production=false && npm run build
sudo systemctl restart alder-api alder-web
```

## Cost Summary (Oracle Cloud Always Free)

| Component | Cost |
|-----------|------|
| Ampere A1 VM (up to 4 × 24 OCPU) | $0 |
| Block storage (200 GB) | $0 |
| Outbound data (10 TB/month) | $0 |
| Autonomous Database (2 OCPU, 20 GB) | $0 |
| Load Balancer (if used) | $0 |
| **Total** | **$0/month** |

Beyond free limits: ~$0.02/GB storage over 200 GB, ~$0.0085/GB egress over
10 TB.
