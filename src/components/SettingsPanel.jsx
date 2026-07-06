import React from 'react';
import { useSettings } from '../context/SettingsContext';
import { X, Save } from 'lucide-react';

export default function SettingsPanel() {
    const { settings, updateSetting, isSettingsOpen, toggleSettings } = useSettings();
    const [localSettings, setLocalSettings] = React.useState(settings);

    // Sincronizar estado local cuando se abre el panel
    React.useEffect(() => {
        if (isSettingsOpen) {
            setLocalSettings(settings);
        }
    }, [isSettingsOpen, settings]);

    if (!isSettingsOpen) return null;

    const handleSave = () => {
        updateSetting('locationCode', localSettings.locationCode);
        updateSetting('locationName', localSettings.locationName);
        updateSetting('serverUrl', localSettings.serverUrl);
        toggleSettings();
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all scale-100">

                {/* Header */}
                <div className="bg-gray-50 dark:bg-gray-900/50 p-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-gray-800 dark:text-white">Configuración</h2>
                    <button
                        onClick={toggleSettings}
                        className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors text-gray-500 dark:text-gray-400"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Código Municipio (AEMET)
                        </label>
                        <input
                            type="text"
                            value={localSettings.locationCode}
                            onChange={(e) => setLocalSettings({ ...localSettings, locationCode: e.target.value })}
                            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            placeholder="Ej: 15002"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Consulta el código de tu municipio en la web de AEMET.
                        </p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Nombre Ubicación
                        </label>
                        <input
                            type="text"
                            value={localSettings.locationName}
                            onChange={(e) => setLocalSettings({ ...localSettings, locationName: e.target.value })}
                            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            placeholder="Ej: Santiago de Compostela"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            URL del Servidor (Histórico)
                        </label>
                        <input
                            type="text"
                            value={settings.serverUrl}
                            onChange={(e) => updateSetting('serverUrl', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white sm:text-sm bg-slate-700/50 border-slate-600 text-white placeholder-slate-400"
                            placeholder="http://areal.duckdns.org:3001"
                        />
                        <p className="text-xs text-slate-400 mt-1">
                            Use "http://localhost:3001" para pruebas locales.
                        </p>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-100 dark:border-gray-700 flex justify-end gap-3">
                    <button
                        onClick={toggleSettings}
                        className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white font-medium transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-md shadow-blue-500/20 flex items-center gap-2 transition-all transform active:scale-95"
                    >
                        <Save size={18} />
                        Guardar Cambios
                    </button>
                </div>
            </div>
        </div>
    );
}
