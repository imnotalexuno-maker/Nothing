package main

import (
	"net/http/httptest"
	"testing"

	"go.mau.fi/whatsmeow/proto/waE2E"
	"go.mau.fi/whatsmeow/types"
	"google.golang.org/protobuf/proto"
)

func TestPrivateJIDPolicy(t *testing.T) {
	cases := []struct{ jid types.JID; want bool }{
		{types.NewJID("5215555555555", types.DefaultUserServer), true},
		{types.NewJID("lid-user", types.HiddenUserServer), true},
		{types.NewJID("12345", types.GroupServer), false},
		{types.NewJID("status", types.BroadcastServer), false},
		{types.JID{}, false},
	}
	for _, tc := range cases {
		if got := privateJID(tc.jid); got != tc.want { t.Fatalf("privateJID(%s)=%v, want %v", tc.jid, got, tc.want) }
	}
}

func TestMessageText(t *testing.T) {
	if got := messageText(&waE2E.Message{Conversation: proto.String("hello")}); got != "hello" {
		t.Fatalf("got %q, want hello", got)
	}
	if got := messageText(nil); got != "" { t.Fatalf("nil message returned %q", got) }
}

func TestHealthEndpoint(t *testing.T) {
	cfg := config{token: "01234567890123456789012345678901"}
	b := &bridge{cfg: cfg}
	req := httptest.NewRequest("GET", "/healthz", nil)
	rec := httptest.NewRecorder()
	b.routes().ServeHTTP(rec, req)
	if rec.Code != 200 { t.Fatalf("health status=%d", rec.Code) }
}
