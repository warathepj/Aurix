package services

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

const (
	// HTTPTimeout bounds every provider request.
	HTTPTimeout = 10 * time.Second
	// maxResponseBytes protects the app from unexpectedly huge responses.
	maxResponseBytes = 2 << 20
)

// HTTPClient returns the shared provider client configuration.
func HTTPClient() *http.Client {
	return &http.Client{Timeout: HTTPTimeout}
}

func fetchJSON(client *http.Client, url string, out any) error {
	if client == nil {
		client = HTTPClient()
	}

	req, err := http.NewRequest(http.MethodGet, url, nil)
	if err != nil {
		return fmt.Errorf("build request: %w", err)
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "Aurix/1.0")

	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 4096))
		return fmt.Errorf("unexpected HTTP status %d", resp.StatusCode)
	}

	decoder := json.NewDecoder(io.LimitReader(resp.Body, maxResponseBytes))
	if err := decoder.Decode(out); err != nil {
		return fmt.Errorf("decode response: %w", err)
	}
	return nil
}

func parseProviderTime(value string) time.Time {
	if value == "" {
		return time.Time{}
	}
	if t, err := time.Parse(time.RFC3339Nano, value); err == nil {
		return t
	}
	return time.Time{}
}

func formatTime(t time.Time) string {
	if t.IsZero() {
		return ""
	}
	return t.UTC().Format(time.RFC3339)
}
