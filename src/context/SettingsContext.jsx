import React, { createContext, useContext, useState, useEffect } from 'react';

const SettingsContext = createContext();

export const SettingsProvider = ({ children }) => {
    // Cargar configuración inicial del localStorage o valores por defecto
    const [settings, setSettings] = useState(() => {
        const saved = localStorage.getItem('app-settings');
        return saved ? JSON.parse(saved) : {
            locationCode: '15002', // Código por defecto (A Coruña)
            locationName: 'Santiago de Compostela',
            refreshInterval: 5, // minutos
            serverUrl: import.meta.env.VITE_API_URL || '' // URL del servidor de historial
        };
    });

    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    // Guardar en localStorage cuando cambie
    useEffect(() => {
        localStorage.setItem('app-settings', JSON.stringify(settings));
    }, [settings]);

    const updateSetting = (key, value) => {
        setSettings(prev => ({
            ...prev,
            [key]: value
        }));
    };

    const toggleSettings = () => setIsSettingsOpen(!isSettingsOpen);

    return (
        <SettingsContext.Provider value={{
            settings,
            updateSetting,
            isSettingsOpen,
            toggleSettings,
            setIsSettingsOpen
        }}>
            {children}
        </SettingsContext.Provider>
    );
};

export const useSettings = () => {
    const context = useContext(SettingsContext);
    if (!context) {
        throw new Error('useSettings debe ser usado dentro de un SettingsProvider');
    }
    return context;
};
