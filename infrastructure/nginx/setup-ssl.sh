#!/bin/bash
# SSL Setup Script for mtaaWIFI
# Run this AFTER deploying to your server with a real domain

set -e

DOMAIN=${1:-yourdomain.com}
EMAIL=${2:-admin@yourdomain.com}

echo "Setting up SSL for $DOMAIN..."

# Install certbot if not present
if ! command -v certbot &> /dev/null; then
  apt-get update && apt-get install -y certbot python3-certbot-nginx
fi

# Create webroot dir for ACME challenge
mkdir -p /var/www/certbot

# Temporarily use HTTP-only nginx for cert issuance
docker-compose stop nginx
certbot certonly \
  --standalone \
  --non-interactive \
  --agree-tos \
  --email "$EMAIL" \
  -d "$DOMAIN"

# Copy certs to nginx ssl dir
mkdir -p /home/claude/mtaaWIFI/infrastructure/nginx/ssl
cp /etc/letsencrypt/live/$DOMAIN/fullchain.pem /home/claude/mtaaWIFI/infrastructure/nginx/ssl/
cp /etc/letsencrypt/live/$DOMAIN/privkey.pem   /home/claude/mtaaWIFI/infrastructure/nginx/ssl/

echo "Certs installed. Restarting nginx..."
docker-compose start nginx
echo "✅ SSL configured for $DOMAIN"
echo "Auto-renewal: add to crontab: 0 0 * * * certbot renew --quiet && docker-compose restart nginx"
