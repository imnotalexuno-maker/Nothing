package main

import (
	"bytes"
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	qrcode "github.com/skip2/go-qrcode"
	_ "modernc.org/sqlite"
	"go.mau.fi/whatsmeow"
	"go.mau.fi/whatsmeow/proto/waE2E"
	"go.mau.fi/whatsmeow/store/sqlstore"
	"go.mau.fi/whatsmeow/types"
	"go.mau.fi/whatsmeow/types/events"
	"github.com/joho/godotenv"
	"google.golang.org/protobuf/proto"
)

type config struct {
	addr, token, dbPath, qrPath, webhookURL, webhookToken string
}

type bridge struct {
	client *whatsmeow.Client
	cfg config
	httpClient *http.Client
	mu sync.RWMutex
	connected bool
}

type sendRequest struct {
	To string `json:"to"`
	Text string `json:"text"`
}

type inboundEvent struct {
	ChatID string `json:"chatId"`
	Sender string `json:"sender"`
	Text string `json:"text"`
	MessageID string `json:"messageId"`
}

func env(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" { return value }
	return fallback
}

func loadConfig() (config, error) {
	cfg := config{
		addr: env("BRIDGE_ADDR", "127.0.0.1:8081"),
		token: strings.TrimSpace(os.Getenv("BRIDGE_API_TOKEN")),
		dbPath: env("BRIDGE_DB_PATH", "./data/whatsmeow.db"),
		qrPath: env("BRIDGE_QR_PATH", "./data/whatsapp-qr.png"),
		webhookURL: env("NOTHING_WEBHOOK_URL", "http://127.0.0.1:3031/events"),
		webhookToken: strings.TrimSpace(os.Getenv("BRIDGE_WEBHOOK_TOKEN")),
	}
	if len(cfg.token) < 32 || len(cfg.webhookToken) < 32 {
		return cfg, errors.New("BRIDGE_API_TOKEN and BRIDGE_WEBHOOK_TOKEN must each contain at least 32 characters")
	}
	host, _, err := net.SplitHostPort(cfg.addr)
	if err != nil { return cfg, fmt.Errorf("invalid BRIDGE_ADDR: %w", err) }
	if ip := net.ParseIP(host); ip == nil || !ip.IsLoopback() {
		return cfg, errors.New("BRIDGE_ADDR must bind to a loopback IP; do not expose the WhatsApp bridge directly")
	}
	return cfg, nil
}

func privateJID(jid types.JID) bool {
	if jid.User == "" { return false }; switch jid.Server { case types.DefaultUserServer, types.HiddenUserServer, types.LegacyUserServer, types.HostedServer, types.HostedLIDServer: return true; default: return false }
}

func messageText(message *waE2E.Message) string {
	if message == nil { return "" }
	if text := message.GetConversation(); text != "" { return text }
	if extended := message.GetExtendedTextMessage(); extended != nil { return extended.GetText() }
	if image := message.GetImageMessage(); image != nil { return image.GetCaption() }
	if video := message.GetVideoMessage(); video != nil { return video.GetCaption() }
	if document := message.GetDocumentMessage(); document != nil { return document.GetCaption() }
	return ""
}

func (b *bridge) emit(event inboundEvent) {
	if b.cfg.webhookURL == "" { return }
	body, err := json.Marshal(event)
	if err != nil { log.Printf("encode webhook: %v", err); return }
	ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, b.cfg.webhookURL, bytes.NewReader(body))
	if err != nil { log.Printf("create webhook: %v", err); return }
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+b.cfg.webhookToken)
	resp, err := b.httpClient.Do(req)
	if err != nil { log.Printf("deliver webhook: %v", err); return }
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 { log.Printf("webhook returned HTTP %d", resp.StatusCode) }
}

func (b *bridge) authorized(r *http.Request) bool {
	value := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
	return len(value) == len(b.cfg.token) && subtle.ConstantTimeCompare([]byte(value), []byte(b.cfg.token)) == 1
}

func (b *bridge) routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"ok": true, "service": "nothing-whatsapp-bridge"})
	})
	mux.HandleFunc("GET /status", func(w http.ResponseWriter, r *http.Request) {
		if !b.authorized(r) { http.Error(w, "unauthorized", http.StatusUnauthorized); return }
		b.mu.RLock(); connected := b.connected; b.mu.RUnlock()
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{"connected": connected, "provider": "whatsmeow"})
	})
	mux.HandleFunc("GET /qr.png", func(w http.ResponseWriter, r *http.Request) {
		if !b.authorized(r) { http.Error(w, "unauthorized", http.StatusUnauthorized); return }
		data, err := os.ReadFile(b.cfg.qrPath)
		if err != nil { http.Error(w, "QR unavailable", http.StatusNotFound); return }
		w.Header().Set("Content-Type", "image/png")
		w.Header().Set("Cache-Control", "no-store")
		_, _ = w.Write(data)
	})
	mux.HandleFunc("POST /send", func(w http.ResponseWriter, r *http.Request) {
		if !b.authorized(r) { http.Error(w, "unauthorized", http.StatusUnauthorized); return }
		r.Body = http.MaxBytesReader(w, r.Body, 16*1024)
		var input sendRequest
		if err := json.NewDecoder(r.Body).Decode(&input); err != nil { http.Error(w, "invalid JSON", http.StatusBadRequest); return }
		if len(input.Text) == 0 || len(input.Text) > 4000 { http.Error(w, "text must be 1-4000 characters", http.StatusBadRequest); return }
		to, err := types.ParseJID(strings.TrimSpace(input.To))
		if err != nil || !privateJID(to) { http.Error(w, "only direct private chat JIDs are accepted", http.StatusBadRequest); return }
		if !b.client.IsConnected() { http.Error(w, "WhatsApp is not connected", http.StatusServiceUnavailable); return }
		ctx, cancel := context.WithTimeout(r.Context(), 20*time.Second)
		defer cancel()
		_, err = b.client.SendMessage(ctx, to, &waE2E.Message{Conversation: proto.String(input.Text)})
		if err != nil { log.Printf("send message: %v", err); http.Error(w, "message send failed", http.StatusBadGateway); return }
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusAccepted)
		_ = json.NewEncoder(w).Encode(map[string]bool{"accepted": true})
	})
	return securityHeaders(mux)
}

func securityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Cache-Control", "no-store")
		next.ServeHTTP(w, r)
	})
}

func main() {
	for _, envPath := range []string{".env", "../.env"} {
		if _, err := os.Stat(envPath); err == nil { _ = godotenv.Load(envPath); break }
	}
	cfg, err := loadConfig()
	if err != nil { log.Fatal(err) }
	if err := os.MkdirAll(filepath.Dir(cfg.dbPath), 0700); err != nil { log.Fatal(err) }
	if err := os.MkdirAll(filepath.Dir(cfg.qrPath), 0700); err != nil { log.Fatal(err) }

	dbURL := "file:" + filepath.ToSlash(cfg.dbPath) + "?_pragma=foreign_keys(1)"
	container, err := sqlstore.New(context.Background(), "sqlite", dbURL, nil)
	if err != nil { log.Fatalf("open WhatsApp session store: %v", err) }
	defer container.Close()

	device, err := container.GetFirstDevice(context.Background())
	if err != nil { log.Fatalf("load WhatsApp device: %v", err) }
	client := whatsmeow.NewClient(device, nil)
	client.EnableAutoReconnect = true
	client.InitialAutoReconnect = true
	b := &bridge{client: client, cfg: cfg, httpClient: &http.Client{Timeout: 10*time.Second}}

	client.AddEventHandler(func(raw any) {
		switch evt := raw.(type) {
		case *events.Connected:
			b.mu.Lock(); b.connected = true; b.mu.Unlock()
			log.Printf("WhatsApp connected")
		case *events.Disconnected:
			b.mu.Lock(); b.connected = false; b.mu.Unlock()
			log.Printf("WhatsApp disconnected; whatsmeow manages reconnection")
		case *events.LoggedOut:
			b.mu.Lock(); b.connected = false; b.mu.Unlock()
			log.Printf("WhatsApp session logged out: %v", evt)
		case *events.Message:
			if evt.Info.IsFromMe || evt.Info.IsGroup || !privateJID(evt.Info.Chat) { return }
			text := strings.TrimSpace(messageText(evt.Message))
			if text == "" { return }
			b.emit(inboundEvent{
				ChatID: evt.Info.Chat.ToNonAD().String(),
				Sender: evt.Info.Sender.ToNonAD().String(),
				Text: text,
				MessageID: string(evt.Info.ID),
			})
		}
	})

	if device.ID == nil {
		qrChan, err := client.GetQRChannel(context.Background())
		if err != nil { log.Fatalf("prepare QR pairing: %v", err) }
		if err := client.Connect(); err != nil { log.Fatalf("connect for QR pairing: %v", err) }
		go func() {
			for item := range qrChan {
				if item.Event == "code" {
					png, err := qrcode.Encode(item.Code, qrcode.Medium, 320)
					if err != nil { log.Printf("generate QR: %v", err); continue }
					if err := os.WriteFile(cfg.qrPath, png, 0600); err != nil { log.Printf("save QR: %v", err); continue }
					log.Printf("Pairing QR saved to %s; retrieve it through authenticated GET /qr.png", cfg.qrPath)
				} else if item.Event == "success" {
					_ = os.Remove(cfg.qrPath)
					log.Printf("WhatsApp pairing completed")
				} else {
					log.Printf("WhatsApp QR event: %s", item.Event)
				}
			}
		}()
	} else {
		if err := client.Connect(); err != nil { log.Fatalf("connect WhatsApp: %v", err) }
	}

	server := &http.Server{Addr: cfg.addr, Handler: b.routes(), ReadHeaderTimeout: 5*time.Second, ReadTimeout: 10*time.Second, WriteTimeout: 25*time.Second, IdleTimeout: 60*time.Second}
	log.Printf("Nothing WhatsApp bridge listening on %s", cfg.addr)
	if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) { log.Fatal(err) }
}
