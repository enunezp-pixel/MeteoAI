/**
 * Service Worker Registration con notificación de actualizaciones
 * Integración con vite-plugin-pwa
 */

import { registerSW } from 'virtual:pwa-register';

let updateSW = null;

export function setupPWA() {
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      // Mostrar notificación al usuario cuando hay una nueva versión
      if (confirm('🔄 Nueva versión disponible. ¿Recargar para actualizar?')) {
        updateSW?.();
      }
    },
    onOfflineReady() {
      console.log('✅ App lista para trabajar offline');
      // Opcional: mostrar un toast
      showToast('App lista para usar sin conexión', 'success');
    },
    onRegistered(registration) {
      console.log('✅ Service Worker registrado');
      // Verificar actualizaciones cada hora
      if (registration) {
        setInterval(() => {
          registration.update();
        }, 60 * 60 * 1000); // 1 hora
      }
    },
    onRegisterError(error) {
      console.error('❌ Error registrando Service Worker:', error);
    }
  });
}

// Función auxiliar para mostrar notificaciones
function showToast(message, type = 'info') {
  // Si tienes react-hot-toast o similar, úsalo aquí
  console.log(`[${type.toUpperCase()}] ${message}`);
  
  // Fallback a notificación nativa del navegador
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('MeteoAreal', {
      body: message,
      icon: '/pwa-192x192.png',
      badge: '/favicon.png'
    });
  }
}

// Exportar función para forzar actualización manualmente
export function checkForUpdates() {
  if (updateSW) {
    updateSW(true);
  }
}
