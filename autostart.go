//go:build !windows

package main

import (
	"fmt"
	"os"
	"path/filepath"

	"github.com/emersion/go-autostart"
)

func syncAutostart(enabled bool) error {
	executable, err := os.Executable()
	if err != nil {
		return fmt.Errorf("resolve executable: %w", err)
	}
	if resolved, err := filepath.EvalSymlinks(executable); err == nil {
		executable = resolved
	}

	app := &autostart.App{
		Name:        "aurix",
		DisplayName: "Aurix",
		Exec:        []string{executable},
	}
	if enabled {
		if err := app.Enable(); err != nil {
			return fmt.Errorf("enable autostart: %w", err)
		}
		return nil
	}
	if !app.IsEnabled() {
		return nil
	}
	if err := app.Disable(); err != nil {
		return fmt.Errorf("disable autostart: %w", err)
	}
	return nil
}
