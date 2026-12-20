export const environment = {
  production: false,
  apiUrl: 'http://localhost:8081/api/v1',
  remoteApiUrl: 'https://huellitasbackend-wjic.onrender.com/api/v1',
  // Seguridad: el Page Access Token de Facebook NUNCA debe vivir en el frontend.
  // Mover la auto-publicación al backend usando variables de entorno del servidor.
  fbPageId: '',
  fbToken: '',
};
