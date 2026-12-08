package config

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
)

const (
	appDirName     = "accounts-updater"
	configFileName = "config.json"
)

// PathStore define la persistencia de la última ruta ingresada por el usuario.
type PathStore interface {
	LoadLastPath() (string, error)
	SaveLastPath(path string) error
}

type fileConfig struct {
	LastPath string `json:"lastPath"`
}

// FilePathStore almacena la última ruta en un archivo JSON en AppData.
type FilePathStore struct {
	filePath string
}

// NewDefaultFilePathStore crea un FilePathStore usando %APPDATA% (o el directorio del ejecutable como respaldo).
func NewDefaultFilePathStore() (*FilePathStore, error) {
	baseDir, err := os.UserConfigDir()
	if err != nil || baseDir == "" {
		exePath, exeErr := os.Executable()
		if exeErr != nil {
			return nil, errors.Join(err, exeErr)
		}
		baseDir = filepath.Dir(exePath)
	}
	return NewFilePathStore(filepath.Join(baseDir, appDirName, configFileName)), nil
}

// NewFilePathStore crea un FilePathStore apuntando a una ruta específica.
func NewFilePathStore(filePath string) *FilePathStore {
	return &FilePathStore{filePath: filePath}
}

// LoadLastPath devuelve la última ruta guardada o una cadena vacía si aún no existe configuración.
func (s *FilePathStore) LoadLastPath() (string, error) {
	data, err := os.ReadFile(s.filePath)
	if err != nil {
		if errors.Is(err, os.ErrNotExist) {
			return "", nil
		}
		return "", err
	}

	var cfg fileConfig
	if err := json.Unmarshal(data, &cfg); err != nil {
		return "", err
	}
	return cfg.LastPath, nil
}

// SaveLastPath persiste la ruta proporcionada creando los directorios necesarios.
func (s *FilePathStore) SaveLastPath(path string) error {
	if err := os.MkdirAll(filepath.Dir(s.filePath), 0o755); err != nil {
		return err
	}

	data, err := json.MarshalIndent(fileConfig{LastPath: path}, "", "    ")
	if err != nil {
		return err
	}
	return os.WriteFile(s.filePath, append(data, '\n'), 0o644)
}
