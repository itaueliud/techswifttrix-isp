#!/bin/bash
# ═══════════════════════════════════════════════════════════════
# mtaaWIFI — Full Setup & Deployment Script
# Run this on your fresh Ubuntu 22.04 / Debian 12 server
# Usage: bash setup.sh [your-domain.com] [admin@your-domain.com]
# ═══════════════════════════════════════════════════════════════
set -e

DOMAIN=${1:-localhost}
EMAIL=${2:-admin@mtaawifi.com}
INSTALL_DIR=/opt/mtaawifi

echo "╔══════════════════════════════════════════╗"
echo "║     mtaaWIFI Platform Setup              ║"
echo "║     Domain: $DOMAIN"
echo "╚══════════════════════════════════════════╝"

# ── 1. System dependencies ───────────────────────────────────────
echo "[1/8] Installing system dependencies..."
apt-get update -qq
apt-get install -y -qq docker.io docker-compose-v2 curl git openssl

# Enable Docker
systemctl enable docker && systemctl start docker
usermod -aG docker $USER

# ── 2. Clone / copy project ──────────────────────────────────────
echo "[2/8] Setting up project directory..."
mkdir -p $INSTALL_DIR
cp -r . $INSTALL_DIR/
cd $INSTALL_DIR

# ── 3. Generate environment file ─────────────────────────────────
echo "[3/8] Generating .env file..."
if [ ! -f .env ]; then
  cp .env.example .env

  # Generate secure secrets
  JWT_SECRET=$(openssl rand -base64 48)
  JWT_REFRESH=$(openssl rand -base64 48)
  ENC_KEY=$(openssl rand -hex 16)
  REDIS_PASS=$(openssl rand -hex 16)
  DB_PASS=$(openssl rand -hex 16)
  GRAFANA_PASS=$(openssl rand -hex 12)

  sed -i "s|CHANGE_ME_to_a_very_long.*|$JWT_SECRET|" .env
  sed -i "s|CHANGE_ME_another_different.*|$JWT_REFRESH|" .env
  sed -i "s|CHANGE_ME_exactly_32_characters!!|${ENC_KEY:0:32}|" .env
  sed -i "s|mtaawifi_redis_2024|$REDIS_PASS|g" .env
  sed -i "s|mtaawifi_secret_2024|$DB_PASS|g" .env
  sed -i "s|mtaawifi_grafana_2024|$GRAFANA_PASS|" .env
  sed -i "s|NEXT_PUBLIC_API_URL=.*|NEXT_PUBLIC_API_URL=https://$DOMAIN/api/v1|" .env
  sed -i "s|NEXT_PUBLIC_WS_URL=.*|NEXT_PUBLIC_WS_URL=https://$DOMAIN|" .env
  sed -i "s|FRONTEND_URL=.*|FRONTEND_URL=https://$DOMAIN|" .env
  sed -i "s|MPESA_CALLBACK_URL=.*|MPESA_CALLBACK_URL=https://$DOMAIN/api/v1/payments/mpesa/callback|" .env
  sed -i "s|SERVER_DOMAIN=.*|SERVER_DOMAIN=$DOMAIN|" .env

  echo "✅ .env generated with secure random secrets"
fi

# ── 4. SSL Certificates ──────────────────────────────────────────
echo "[4/8] Setting up SSL..."
mkdir -p infrastructure/nginx/ssl

if [ "$DOMAIN" = "localhost" ]; then
  # Self-signed for local dev
  openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout infrastructure/nginx/ssl/privkey.pem \
    -out    infrastructure/nginx/ssl/fullchain.pem \
    -subj "/C=KE/ST=Nairobi/L=Nairobi/O=mtaaWIFI/CN=localhost" 2>/dev/null
  echo "✅ Self-signed SSL certs generated (dev)"
else
  # Production SSL via certbot
  apt-get install -y -qq certbot
  certbot certonly --standalone --non-interactive --agree-tos \
    --email "$EMAIL" -d "$DOMAIN" 2>/dev/null || true
  if [ -d "/etc/letsencrypt/live/$DOMAIN" ]; then
    cp /etc/letsencrypt/live/$DOMAIN/fullchain.pem infrastructure/nginx/ssl/
    cp /etc/letsencrypt/live/$DOMAIN/privkey.pem   infrastructure/nginx/ssl/
    echo "✅ Let's Encrypt SSL installed for $DOMAIN"
    # Auto-renew cron
    (crontab -l 2>/dev/null; echo "0 3 * * * certbot renew --quiet && docker compose -f $INSTALL_DIR/docker-compose.yml restart nginx") | crontab -
  else
    # Fallback to self-signed if certbot fails
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
      -keyout infrastructure/nginx/ssl/privkey.pem \
      -out    infrastructure/nginx/ssl/fullchain.pem \
      -subj "/C=KE/ST=Nairobi/L=Nairobi/O=mtaaWIFI/CN=$DOMAIN" 2>/dev/null
    echo "⚠️  Certbot failed — using self-signed certs. Fix DNS then re-run."
  fi
fi

# ── 5. Build and start containers ───────────────────────────────
echo "[5/8] Building Docker images (this may take a few minutes)..."
docker compose build --quiet

echo "[6/8] Starting all services..."
docker compose up -d

# ── 6. Wait for database ─────────────────────────────────────────
echo "[7/8] Waiting for database..."
sleep 10
until docker compose exec -T postgres pg_isready -U mtaawifi -q 2>/dev/null; do
  echo "  DB not ready yet, waiting..."
  sleep 5
done
echo "✅ Database ready"

# ── 7. Health check ─────────────────────────────────────────────
echo "[8/8] Running health check..."
sleep 5
HEALTH=$(curl -sf http://localhost:3001/api/v1/admin/health 2>/dev/null || echo '{"status":"starting"}')
echo "Health: $HEALTH"

# ── Done ─────────────────────────────────────────────────────────
echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║           mtaaWIFI is now running! 🎉               ║"
echo "╠══════════════════════════════════════════════════════╣"
echo "║  Frontend:   https://$DOMAIN"
echo "║  Admin:      https://$DOMAIN/admin/dashboard"
echo "║  API Docs:   https://$DOMAIN/api/docs"
echo "║  Grafana:    https://$DOMAIN:3003 (admin/$(grep GRAFANA_PASSWORD .env | cut -d= -f2))"
echo "╠══════════════════════════════════════════════════════╣"
echo "║  Admin login: admin@mtaawifi.com / Admin@2024!"
echo "║  (Change this immediately in Admin → Settings)"
echo "╠══════════════════════════════════════════════════════╣"
echo "║  Next steps:"
echo "║  1. Edit .env with your M-Pesa Daraja credentials"
echo "║  2. Run: docker compose restart backend"
echo "║  3. Register as a provider and add your router"
echo "║  4. Download the .rsc script and paste into MikroTik"
echo "╚══════════════════════════════════════════════════════╝"
