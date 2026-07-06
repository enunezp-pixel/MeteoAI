# 🚀 PWA Setup Completado

## ✅ Configuración Implementada

### 1. **Manifest Web App**
- ✅ Actualizado a MeteoAreal
- ✅ Orientación: Portrait
- ✅ Display: Standalone
- ✅ Iconos optimizados (192x192, 512x512)
- ✅ Screenshots añadidos (placeholders)

### 2. **Estrategias de Caché**

#### **Network First** (Datos frescos prioritarios)
- API WeewX: 5 minutos de caché
- APIs externas (AEMET, MeteoGalicia): 15 minutos

#### **Cache First** (Contenido estático)
- Imágenes: 30 días
- Fuentes Google: 1 año
- Fuentes Gstatic: 1 año

#### **Stale While Revalidate** (Balance)
- CDN externos: 7 días
- JS/CSS: 7 días

### 3. **Service Worker**
- ✅ Registro automático
- ✅ Actualizaciones automáticas
- ✅ Notificaciones de nueva versión
- ✅ Soporte offline
- ✅ Verificación de actualizaciones cada hora

## 📱 Instalación

### Android (Chrome/Edge)
1. Visita la web
2. Menú (⋮) → "Agregar a pantalla de inicio"
3. O aparecerá banner automático de instalación

### iOS (Safari)
1. Visita la web
2. Botón compartir (⬆️)
3. "Añadir a pantalla de inicio"

## 🔧 Mejoras Futuras Recomendadas

### Screenshots Reales
Reemplaza los placeholders actuales con screenshots reales:

```bash
# Capturar screenshots desde el navegador
# Mobile: 540x720px mínimo
# Desktop: 1280x720px mínimo
```

1. Navega a tu app en el navegador
2. Abre DevTools → Device Mode (móvil)
3. Captura screenshot: Cmd/Ctrl + Shift + P → "Capture screenshot"
4. Guarda en `public/screenshots/`
5. Actualiza el manifest.json con las rutas correctas

Ejemplo:
```json
"screenshots": [
  {
    "src": "screenshots/mobile-dashboard.png",
    "sizes": "540x960",
    "type": "image/png",
    "form_factor": "narrow",
    "label": "Dashboard principal"
  },
  {
    "src": "screenshots/desktop-charts.png",
    "sizes": "1280x720",
    "type": "image/png",
    "form_factor": "wide",
    "label": "Gráficas meteorológicas"
  }
]
```

### Notificaciones Push (Opcional)
Si quieres añadir notificaciones push para alertas meteorológicas:
- Configurar Firebase Cloud Messaging
- Añadir permisos de notificación
- Implementar background sync

### Background Sync (Opcional)
Para sincronizar datos cuando recupere conexión:
- Implementar en el Service Worker
- Útil para envío de datos offline

## 🧪 Testing

```bash
# Construir versión de producción
npm run build

# Previsualizar con PWA activo
npm run preview

# Verificar en Chrome DevTools
# Application → Manifest
# Application → Service Workers
# Application → Cache Storage
```

## 🐛 Troubleshooting

### El Service Worker no se actualiza
```javascript
// En la consola del navegador
navigator.serviceWorker.getRegistrations().then(registrations => {
  registrations.forEach(r => r.unregister())
})
location.reload()
```

### La app no se instala en iOS
- Verifica que `apple-touch-icon` esté presente
- Asegúrate de usar HTTPS (requerido en iOS)
- Los iconos deben ser PNG (no SVG)

### Caché obsoleta
El Service Worker limpia cachés antiguas automáticamente.
Para forzar limpieza manual: Application → Clear Storage en DevTools

## 📊 Métricas PWA

Verifica tu PWA con:
- Lighthouse (Chrome DevTools → Lighthouse)
- PWA Builder: https://www.pwabuilder.com/
- Web.dev Measure: https://web.dev/measure/

---

**Última actualización**: 2026-01-22
