#!/usr/bin/env bash
# ============================================================================
# Alder Urban Development - Deployment Script for Oracle Cloud (or any Linux VM)
# Run from the repo root on your Oracle Cloud VM after cloning this repo
# ============================================================================
set -euo pipefail

# --- Configuration (edit these or pass as env vars) ---
DOMAIN="${DOMAIN:-your-domain.com}"
REPO_URL="${REPO_URL:-https://github.com/your-org/alder-urban-development.git}"
DEPLOY_DIR="${DEPLOY_DIR:-/var/www/alder}"
ALDER_USER="${ALDER_USER:-alder}"
BACKEND_PORT=8000
FRONTEND_PORT=3000

echo "========================================================================"
echo "  Alder Urban Development - Deployment Script"
echo "  Domain:   $DOMAIN"
echo "  Deploy to: $DEPLOY_DIR"
echo "========================================================================"

# --- 0. Prerequisites check ---
if [[ $EUID -eq 0 ]]; then
  echo "ERROR: Do not run as root. Run as the 'alder' user or a sudo-enabled user."
  exit 1
fi

command -v git >/dev/null || { echo "ERROR: git not installed"; exit 1; }
command -v node >/dev/null || { echo "ERROR: node not installed"; exit 1; }
command -v npm >/dev/null || { echo "ERROR: npm not installed"; exit 1; }
command -v python3 >/dev/null || { echo "ERROR: python3 not installed"; exit 1; }
command -v pip >/dev/null || { echo "ERROR: pip not installed"; exit 1; }
command -v nginx >/dev/null || { echo "ERROR: nginx not installed"; exit 1; }
command -v sudo >/dev/null || { echo "ERROR: sudo not installed"; exit 1; }

echo "[OK] Prerequisites present"

# --- 1. Create system user ---
if ! id "$ALDER_USER" &>/dev/null; then
  echo "Creating system user: $ALDER_USER"
  sudo useradd -m -s /bin/bash "$ALDER_USER"
fi

# --- 2. Clone or update repository ---
if [[ ! -d "$DEPLOY_DIR/.git" ]]; then
  echo "Cloning repository into $DEPLOY_DIR..."
  sudo mkdir -p "$(dirname "$DEPLOY_DIR")"
  sudo git clone "$REPO_URL" "$DEPLOY_DIR"
else
  echo "Repository exists. Pulling latest changes..."
  sudo -u "$ALDER_USER" git -C "$DEPLOY_DIR" pull origin main
fi

sudo chown -R "$ALDER_USER:$ALDER_USER" "$DEPLOY_DIR"

# --- 3. Backend setup ---
echo "Setting up FastAPI backend..."
cd "$DEPLOY_DIR/backend"

# Python virtual environment
if [[ ! -d "$DEPLOY_DIR/backend/.venv" ]]; then
  python3 -m venv "$DEPLOY_DIR/backend/.venv"
fi
source "$DEPLOY_DIR/backend/.venv/bin/activate"
pip install --upgrade pip
pip install -r requirements.txt

# Initialize database
python -m app.db.bootstrap init

# Create initial super admin (interactive or via env)
if [[ -z "${ADMIN_EMAIL:-}" ]]; then
  echo "NOTE: Creating super admin user. You will be prompted for email/password."
  python -m app.db.bootstrap create-user --role super_admin || true
else
  python -m app.db.bootstrap create-user \
    --email "$ADMIN_EMAIL" \
    --name "${ADMIN_NAME:-Admin}" \
    --role super_admin \
    --password "${ADMIN_PASSWORD}" || true
fi

deactivate

# --- 4. Frontend setup ---
echo "Setting up Next.js frontend..."
cd "$DEPLOY_DIR"
npm ci --production=false  # devDependencies needed for build
npm run build

# --- 5. Environment file ---
if [[ ! -f "$DEPLOY_DIR/.env" ]]; then
  echo "Creating .env from template..."
  cp "$DEPLOY_DIR/deploy/env.production" "$DEPLOY_DIR/.env"
  sudo sed -i "s|{{DOMAIN}}|$DOMAIN|g" "$DEPLOY_DIR/.env"
  echo "WARNING: Edit $DEPLOY_DIR/.env with real JWT_SECRET, REVALIDATE_SECRET, DATABASE_URL!"
fi
sudo chown "$ALDER_USER:$ALDER_USER" "$DEPLOY_DIR/.env"
sudo chmod 600 "$DEPLOY_DIR/.env"

# --- 6. Media directory ---
sudo mkdir -p "$DEPLOY_DIR/public/media"
sudo chown "$ALDER_USER:$ALDER_USER" "$DEPLOY_DIR/public/media"

# --- 7. Systemd units ---
echo "Installing systemd units..."
sudo cp "$DEPLOY_DIR/deploy/systemd/alder-api.service" /etc/systemd/system/
sudo cp "$DEPLOY_DIR/deploy/systemd/alder-web.service" /etc/systemd/system/
sudo systemctl daemon-reload

# --- 8. Nginx configuration ---
echo "Installing Nginx config..."
sudo cp "$DEPLOY_DIR/deploy/nginx/alder.conf" /etc/nginx/sites-available/alder
sudo sed -i "s|{{DOMAIN}}|$DOMAIN|g" /etc/nginx/sites-available/alder

# Enable site (Debian/Ubuntu style)
if [[ -d /etc/nginx/sites-enabled ]]; then
  sudo ln -sf /etc/nginx/sites-available/alder /etc/nginx/sites-enabled/alder
  # Remove default site if it conflicts
  sudo rm -f /etc/nginx/sites-enabled/default
fi

# Test nginx config
sudo nginx -t
sudo systemctl enable nginx
sudo systemctl restart nginx

# --- 9. Start services ---
echo "Starting services..."
sudo systemctl enable alder-api
sudo systemctl enable alder-web
sudo systemctl restart alder-api
sudo systemctl restart alder-web

# --- 10. Verify ---
sleep 5
echo ""
echo "========================================================================"
echo "  Verification"
echo "========================================================================"
echo -n "  FastAPI health:   "
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8000/api/v1/health || echo "FAILED"
echo ""
echo -n "  Next.js health:   "
curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3000/ || echo "FAILED"
echo ""
echo -n "  Public site:      "
curl -s -o /dev/null -w "%{http_code}" "https://$DOMAIN/" || echo "FAILED (check DNS/SSL)"
echo ""
echo "========================================================================"
echo "  NEXT STEPS:"
echo "  1. Edit $DEPLOY_DIR/.env with real JWT_SECRET, REVALIDATE_SECRET, DATABASE_URL"
echo "  2. Run: sudo systemctl restart alder-api"
echo "  3. Obtain SSL cert: sudo certbot --nginx -d $DOMAIN -d www.$DOMAIN"
echo "  4. Open firewall ports 80/443 in Oracle Cloud Console"
echo "========================================================================"
