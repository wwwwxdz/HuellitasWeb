package main

import (
	"bufio"
	"fmt"
	"os"
	"strings"

	"accounts-updater/internal/accounts"
	"accounts-updater/internal/config"
)

func main() {
	reader := bufio.NewReader(os.Stdin)

	store, err := config.NewDefaultFilePathStore()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Advertencia: no se pudo inicializar la configuración: %v\n", err)
	}

	var lastPath string
	if store != nil {
		lastPath, _ = store.LoadLastPath()
	}

	if lastPath != "" {
		fmt.Printf("Ruta de accounts.json [última: %s]\n(Presiona Enter para usar la última o pega una nueva): ", lastPath)
	} else {
		fmt.Print("Ingresa la ruta de accounts.json (o carpeta que lo contiene): ")
	}

	input, err := reader.ReadString('\n')
	if err != nil && len(input) == 0 {
		fmt.Fprintf(os.Stderr, "Error leyendo entrada: %v\n", err)
		waitExit(reader)
		os.Exit(1)
	}

	input = strings.TrimSpace(input)
	if input == "" {
		input = lastPath
	}

	resolvedPath, err := accounts.ResolveAccountsPath(input)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error: %v\n", err)
		waitExit(reader)
		os.Exit(1)
	}

	res, err := accounts.EnableEntitlements(resolvedPath)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error: %v\n", err)
		waitExit(reader)
		os.Exit(1)
	}

	if store != nil {
		if saveErr := store.SaveLastPath(res.ResolvedPath); saveErr != nil {
			fmt.Fprintf(os.Stderr, "Advertencia: no se pudo guardar la ruta: %v\n", saveErr)
		}
	}

	fmt.Printf("ok (cuentas actualizadas: %d)\n", res.AccountsUpdated)
	waitExit(reader)
}

func waitExit(reader *bufio.Reader) {
	fmt.Print("Presiona Enter para salir...")
	_, _ = reader.ReadString('\n')
}
