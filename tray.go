package main

import (
	"runtime"
	"sync"

	"github.com/energye/systray"
)

type trayController struct {
	icon       []byte
	logf       func(string, ...any)
	onShow     func()
	onRefresh  func()
	onSettings func()
	onQuit     func()

	mu        sync.Mutex
	end       func()
	startOnce sync.Once
	quitOnce  sync.Once
}

func (t *trayController) start() {
	t.startOnce.Do(func() {
		go func() {
			defer func() {
				if r := recover(); r != nil && t.logf != nil {
					t.logf("tray unavailable: %v", r)
				}
			}()
			start, end := systray.RunWithExternalLoop(t.onReady, func() {})
			t.mu.Lock()
			t.end = end
			t.mu.Unlock()
			if start != nil {
				start()
			}
		}()
	})
}

func (t *trayController) stop() {
	t.quitOnce.Do(func() {
		defer func() {
			if r := recover(); r != nil && t.logf != nil {
				t.logf("tray stop: %v", r)
			}
		}()
		t.mu.Lock()
		end := t.end
		t.mu.Unlock()
		if end != nil {
			end()
			return
		}
		systray.Quit()
	})
}

func (t *trayController) onReady() {
	defer func() {
		if r := recover(); r != nil && t.logf != nil {
			t.logf("tray setup: %v", r)
		}
	}()

	if runtime.GOOS == "darwin" {
		systray.SetTemplateIcon(t.icon, t.icon)
	} else {
		systray.SetIcon(t.icon)
	}
	systray.SetTitle("Aurix")
	systray.SetTooltip("Aurix — Precision Telemetry")
	systray.SetOnClick(func(systray.IMenu) {
		if t.onShow != nil {
			t.onShow()
		}
	})

	mShow := systray.AddMenuItem("Show", "Show the Aurix dashboard")
	mRefresh := systray.AddMenuItem("Refresh", "Refresh all dashboard data")
	mSettings := systray.AddMenuItem("Settings", "Open dashboard settings")
	systray.AddSeparator()
	mQuit := systray.AddMenuItem("Quit", "Quit Aurix")

	mShow.Click(func() {
		if t.onShow != nil {
			t.onShow()
		}
	})
	mRefresh.Click(func() {
		if t.onRefresh != nil {
			t.onRefresh()
		}
	})
	mSettings.Click(func() {
		if t.onSettings != nil {
			t.onSettings()
		}
	})
	mQuit.Click(func() {
		if t.onQuit != nil {
			t.onQuit()
		}
	})
}
