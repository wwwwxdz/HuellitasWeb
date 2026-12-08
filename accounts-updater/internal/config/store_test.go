package config

import (
	"path/filepath"
	"testing"
)

func TestFilePathStore(t *testing.T) {
	cfgFile := filepath.Join(t.TempDir(), "sub", "config.json")
	store := NewFilePathStore(cfgFile)

	initial, err := store.LoadLastPath()
	if err != nil {
		t.Fatalf("initial LoadLastPath failed: %v", err)
	}
	if initial != "" {
		t.Fatalf("expected empty initial path, got %q", initial)
	}

	want := `C:\Users\User\AppData\Roaming\PrismLauncher\accounts.json`
	if err := store.SaveLastPath(want); err != nil {
		t.Fatalf("SaveLastPath failed: %v", err)
	}

	got, err := store.LoadLastPath()
	if err != nil {
		t.Fatalf("LoadLastPath failed: %v", err)
	}
	if got != want {
		t.Fatalf("expected %q, got %q", want, got)
	}
}
