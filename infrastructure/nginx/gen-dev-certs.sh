#!/bin/bash
# Generate self-signed SSL certs for local development
mkdir -p /home/claude/mtaaWIFI/infrastructure/nginx/ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /home/claude/mtaaWIFI/infrastructure/nginx/ssl/privkey.pem \
  -out    /home/claude/mtaaWIFI/infrastructure/nginx/ssl/fullchain.pem \
  -subj "/C=KE/ST=Nairobi/L=Nairobi/O=mtaaWIFI/CN=localhost"
echo "Self-signed certs generated for local development."
echo "For production, run setup-ssl.sh with your real domain."
