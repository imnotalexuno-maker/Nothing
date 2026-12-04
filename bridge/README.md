# Nothing WhatsApp Bridge

The bridge isolates WhatsApp transport from the Node.js bot. It uses whatsmeow directly (not Baileys and not Evolution Go).

## Requirements
- Go 1.26+
- Network access to WhatsApp
- A private host for the bridge and Node.js runtime

## Configuration
Set these environment variables in the bridge process:

- `BRIDGE_API_TOKEN`: random secret, at least 32 characters.
- `BRIDGE_WEBHOOK_TOKEN`: a different random secret, at least 32 characters.
- `BRIDGE_ADDR`: defaults to `127.0.0.1:8081`; the service refuses non-loopback binding.
- `BRIDGE_DB_PATH`: defaults to `./data/whatsmeow.db`.
- `BRIDGE_QR_PATH`: defaults to `./data/whatsapp-qr.png`.
- `NOTHING_WEBHOOK_URL`: defaults to `http://127.0.0.1:3031/events`.

The Node.js process must use the same API and webhook tokens, respectively. Keep the two secrets different. Do not expose the bridge port publicly or commit secrets/session databases.

## Run
From this directory:

```sh
go mod tidy
go test ./...
go run ./cmd/nothing-bridge
```

The first run creates a QR PNG in the configured data directory. Retrieve it using authenticated `GET /qr.png` on the loopback host (for example through an SSH tunnel). After linking, the QR is removed. Device credentials persist in the SQLite database.

## API
- `GET /healthz`: liveness probe.
- `GET /status`: authenticated connection status.
- `GET /qr.png`: authenticated pairing QR image.
- `POST /send`: authenticated private-chat text send. JSON: `{"to":"5215555555555@s.whatsapp.net","text":"hello"}`.

Only direct JIDs on `s.whatsapp.net` are accepted for inbound processing and outbound sends. Group, broadcast, status, and other server types are rejected/ignored.

This bridge uses an unofficial WhatsApp Web protocol implementation. It is not affiliated with WhatsApp. Use only an account you are authorized to link.
