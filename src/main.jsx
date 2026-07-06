import React from 'react';
import { createRoot } from 'react-dom/client';
import './initHighcharts'; // Initialize Highcharts
import './i18n';

import './index.css'  // ✅ Esta línea debe estar
import App from './App';

// Registro del Service Worker para PWA
import { setupPWA } from './registerSW';

createRoot(document.getElementById('root')).render(
  <App />
);

// Inicializar PWA después de que React esté montado
setupPWA();
