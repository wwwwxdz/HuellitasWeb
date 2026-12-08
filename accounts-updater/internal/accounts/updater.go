package accounts

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

const defaultFileName = "accounts.json"

// Result resume la operación realizada sobre accounts.json.
type Result struct {
	ResolvedPath    string
	AccountsUpdated int
}

// ResolveAccountsPath limpia comillas/espacios y, si la ruta es un directorio, añade accounts.json.
func ResolveAccountsPath(rawPath string) (string, error) {
	cleaned := strings.TrimSpace(rawPath)
	cleaned = strings.Trim(cleaned, `"'`)
	cleaned = strings.TrimSpace(cleaned)
	if cleaned == "" {
		return "", errors.New("la ruta está vacía")
	}

	info, err := os.Stat(cleaned)
	if err != nil {
		return "", fmt.Errorf("no se pudo acceder a %q: %w", cleaned, err)
	}
	if info.IsDir() {
		cleaned = filepath.Join(cleaned, defaultFileName)
		if _, err := os.Stat(cleaned); err != nil {
			return "", fmt.Errorf("no se encontró %s en la carpeta: %w", defaultFileName, err)
		}
	}
	return cleaned, nil
}

// EnableEntitlements actualiza canPlayMinecraft y ownsMinecraft a true en todas las cuentas de accounts.json.
func EnableEntitlements(filePath string) (Result, error) {
	raw, err := os.ReadFile(filePath)
	if err != nil {
		return Result{}, fmt.Errorf("error leyendo %q: %w", filePath, err)
	}

	var root map[string]any
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.UseNumber()
	if err := dec.Decode(&root); err != nil {
		return Result{}, fmt.Errorf("JSON inválido en %q: %w", filePath, err)
	}

	accountsRaw, ok := root["accounts"]
	if !ok {
		return Result{}, errors.New("el archivo no contiene la clave 'accounts'")
	}

	accountsList, ok := accountsRaw.([]any)
	if !ok {
		return Result{}, errors.New("la clave 'accounts' no es una lista")
	}

	updated := 0
	for _, item := range accountsList {
		accMap, ok := item.(map[string]any)
		if !ok {
			continue
		}
		entRaw, hasEnt := accMap["entitlement"]
		if !hasEnt {
			continue
		}
		entMap, ok := entRaw.(map[string]any)
		if !ok {
			continue
		}

		changed := false
		if val, exists := entMap["canPlayMinecraft"]; !exists || val != true {
			entMap["canPlayMinecraft"] = true
			changed = true
		}
		if val, exists := entMap["ownsMinecraft"]; !exists || val != true {
			entMap["ownsMinecraft"] = true
			changed = true
		}
		if changed {
			updated++
		}
	}

	var buf bytes.Buffer
	enc := json.NewEncoder(&buf)
	enc.SetEscapeHTML(false)
	enc.SetIndent("", "    ")
	if err := enc.Encode(root); err != nil {
		return Result{}, fmt.Errorf("error serializando JSON: %w", err)
	}

	if err := os.WriteFile(filePath, buf.Bytes(), 0o644); err != nil {
		return Result{}, fmt.Errorf("error escribiendo %q: %w", filePath, err)
	}

	return Result{
		ResolvedPath:    filePath,
		AccountsUpdated: updated,
	}, nil
}
