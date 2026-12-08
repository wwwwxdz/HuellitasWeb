package accounts

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestEnableEntitlements(t *testing.T) {
	dir := t.TempDir()
	file := filepath.Join(dir, "accounts.json")

	sample := `{
    "accounts": [
        {
            "entitlement": {
                "canPlayMinecraft": false,
                "ownsMinecraft": false
            },
            "msa": {
                "exp": 1795575314,
                "iat": 1795571715,
                "token": "abc&def=123"
            },
            "type": "MSA"
        },
        {
            "active": true,
            "entitlement": {
                "canPlayMinecraft": true,
                "ownsMinecraft": true
            },
            "type": "Offline"
        }
    ],
    "formatVersion": 3
}`
	if err := os.WriteFile(file, []byte(sample), 0o644); err != nil {
		t.Fatalf("write sample: %v", err)
	}

	res, err := EnableEntitlements(file)
	if err != nil {
		t.Fatalf("EnableEntitlements failed: %v", err)
	}
	if res.AccountsUpdated != 1 {
		t.Fatalf("expected 1 account updated, got %d", res.AccountsUpdated)
	}

	outBytes, err := os.ReadFile(file)
	if err != nil {
		t.Fatalf("read output: %v", err)
	}
	out := string(outBytes)

	if strings.Contains(out, `"canPlayMinecraft": false`) {
		t.Fatalf("canPlayMinecraft is still false:\n%s", out)
	}
	if strings.Contains(out, `"ownsMinecraft": false`) {
		t.Fatalf("ownsMinecraft is still false:\n%s", out)
	}
	if !strings.Contains(out, `"token": "abc&def=123"`) {
		t.Fatalf("token was altered or HTML-escaped:\n%s", out)
	}
	if !strings.Contains(out, `"exp": 1795575314`) {
		t.Fatalf("large integer exp was altered:\n%s", out)
	}
}

func TestResolveAccountsPath(t *testing.T) {
	dir := t.TempDir()
	file := filepath.Join(dir, "accounts.json")
	if err := os.WriteFile(file, []byte(`{}`), 0o644); err != nil {
		t.Fatalf("write file: %v", err)
	}

	gotFromDir, err := ResolveAccountsPath(`"` + dir + `"`)
	if err != nil {
		t.Fatalf("ResolveAccountsPath dir failed: %v", err)
	}
	if gotFromDir != file {
		t.Fatalf("expected %q, got %q", file, gotFromDir)
	}

	gotFromFile, err := ResolveAccountsPath("  '" + file + "'  ")
	if err != nil {
		t.Fatalf("ResolveAccountsPath file failed: %v", err)
	}
	if gotFromFile != file {
		t.Fatalf("expected %q, got %q", file, gotFromFile)
	}
}
