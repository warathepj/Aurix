//go:build windows

package main

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"golang.org/x/sys/windows/registry"
)

const (
	autostartRunKey = `Software\Microsoft\Windows\CurrentVersion\Run`
	autostartValue  = "aurix"
)

func syncAutostart(enabled bool) error {
	executable, err := os.Executable()
	if err != nil {
		return fmt.Errorf("resolve executable: %w", err)
	}
	if resolved, err := filepath.EvalSymlinks(executable); err == nil {
		executable = resolved
	}

	key, err := registry.OpenKey(registry.CURRENT_USER, autostartRunKey, registry.QUERY_VALUE|registry.SET_VALUE)
	if err != nil {
		return fmt.Errorf("open autostart registry key: %w", err)
	}
	defer key.Close()

	if enabled {
		command := `"` + executable + `"`
		if err := key.SetStringValue(autostartValue, command); err != nil {
			return fmt.Errorf("enable autostart: %w", err)
		}
		return nil
	}

	current, _, err := key.GetStringValue(autostartValue)
	if err != nil {
		if err == registry.ErrNotExist {
			return nil
		}
		return fmt.Errorf("read autostart value: %w", err)
	}
	if strings.TrimSpace(current) == "" {
		return nil
	}
	if err := key.DeleteValue(autostartValue); err != nil && err != registry.ErrNotExist {
		return fmt.Errorf("disable autostart: %w", err)
	}
	return nil
}
