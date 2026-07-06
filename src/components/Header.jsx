import { useState, useEffect } from "react";
import { Menu, X, Sun, Moon, Settings } from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import { useMqttData } from "../services/Mqtt";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

import useWeewx from "../hooks/useWeewx";

export default function Header() {
    const { config } = useWeewx();
    const { t, i18n } = useTranslation();
    const [open, setOpen] = useState(false);
    const [darkMode, setDarkMode] = useState(() => {
        const saved = localStorage.getItem('darkMode');
        if (saved !== null) {
            return saved === 'true';
        }
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    });
    const { toggleSettings } = useSettings();
    const { isConnected, lastMessageTime } = useMqttData();
    const [ping, setPing] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();

    // Apply dark mode to document
    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('darkMode', darkMode);
    }, [darkMode]);

    // Trigger ping animation when lastMessageTime changes
    useEffect(() => {
        if (lastMessageTime) {
            setPing(true);
            const timer = setTimeout(() => setPing(false), 1000);
            return () => clearTimeout(timer);
        }
    }, [lastMessageTime]);

    const handleNavClick = (sectionId) => {
        if (location.pathname !== '/') {
            navigate('/');
            // Wait for navigation
            setTimeout(() => {
                scrollToSection(sectionId);
            }, 300);
        } else {
            scrollToSection(sectionId);
        }
        setOpen(false);
    };

    const scrollToSection = (sectionId) => {
        if (sectionId === 'top') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            const element = document.getElementById(sectionId);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }
    };

    return (
        <header className="mb-5">
            <div className="bg-white dark:bg-gray-900 dark:text-gray-100  rounded-xl shadow-md">
                <nav className="max-w-6xl mx-auto px-4 md:px-6 py-4 flex items-center justify-between">

                    {/* Logo & Status */}
                    <div className="flex items-center gap-4">
                        {/* Indicador de conexión */}
                        <div className="flex items-center gap-2" title={isConnected ? t('header.connected') : t('header.disconnected')}>
                            <div className="relative flex h-3 w-3">
                                {isConnected && lastMessageTime && (
                                    <>
                                        <span className="mqtt-pulse-ring absolute -inset-1 rounded-full bg-green-400"></span>
                                        <span className="mqtt-pulse-ring absolute -inset-2 rounded-full bg-green-300" style={{ animationDelay: '750ms' }}></span>
                                    </>
                                )}
                                <span className={`relative inline-flex rounded-full h-3 w-3 ${isConnected && lastMessageTime ? 'bg-green-500' : 'bg-red-500'}`}></span>
                            </div>
                        </div>

                        {/* Logo MeteoAreal con tiempo actualizado debajo */}
                        <div className="flex flex-col items-center">
                            <div
                                className="text-2xl font-bold text-blue-600 dark:text-blue-400 cursor-pointer"
                                onClick={() => handleNavClick('top')}
                            >
                                {config?.title || 'MeteoAreal'}
                            </div>

                            {/* Tiempo de actualización - Ahora debajo del logo */}
                            {lastMessageTime && lastMessageTime instanceof Date && (
                                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    {t('header.updatedAt')} {lastMessageTime.toLocaleTimeString('es-ES')}
                                </div>
                            )}
                        </div>
                    </div>
                    {/* Desktop Menu */}
                    <ul className="hidden md:flex gap-6 text-gray-700 dark:text-gray-300 font-medium">
                        <li className="hover:text-blue-500 cursor-pointer" onClick={() => handleNavClick('top')}>{t('header.home')}</li>
                        <li className="hover:text-blue-500 cursor-pointer" onClick={() => handleNavClick('summary-section')}>{t('header.data')}</li>
                        <li className="hover:text-blue-500 cursor-pointer" onClick={() => handleNavClick('charts-section')}>{t('header.charts')}</li>
                        <li className="hover:text-blue-500 cursor-pointer" onClick={() => handleNavClick('records-section')}>{t('header.extremes')}</li>
                        <li className="hover:text-blue-500 cursor-pointer">
                            <Link to="/history">{t('header.history')}</Link>
                        </li>
                        <li className="hover:text-blue-500 cursor-pointer text-red-500 font-bold">
                            <Link to="/sql">SQL</Link>
                        </li>
                        <li className="hover:text-blue-500 cursor-pointer text-purple-500 font-bold">
                            <Link to="/ai">{t('header.ai')}</Link>
                        </li>
                    </ul>

                    <div className="flex items-center gap-4">

                        {/* Dark mode toggle */}
                        <button
                            onClick={() => setDarkMode(!darkMode)}
                            className="p-2 hover:border-blue-500 hover:bg-gray-700 dark:hover:bg-gray-800 rounded-full transition-colors text-gray-200 dark:text-gray-300"
                            title={darkMode ? t('header.lightMode') : t('header.darkMode')}
                        >
                            {darkMode ? <Sun size={24} /> : <Moon size={24} />}
                        </button>

                        {/* Language Selector */}
                        <div className="flex items-center">
                            <select
                                value={i18n.language.split('-')[0]}
                                onChange={(e) => i18n.changeLanguage(e.target.value)}
                                className="bg-transparent text-sm font-medium text-gray-700 dark:text-gray-300 border-none focus:ring-0 cursor-pointer outline-none hover:text-blue-500 transition-colors"
                            >
                                <option value="es" className="bg-white dark:bg-gray-800 text-gray-800 dark:text-white">ES</option>
                                <option value="en" className="bg-white dark:bg-gray-800 text-gray-800 dark:text-white">EN</option>
                                <option value="gl" className="bg-white dark:bg-gray-800 text-gray-800 dark:text-white">GL</option>
                                <option value="pt" className="bg-white dark:bg-gray-800 text-gray-800 dark:text-white">PT</option>
                                <option value="it" className="bg-white dark:bg-gray-800 text-gray-800 dark:text-white">IT</option>
                            </select>
                        </div>

                        {/* Settings button */}
                        <button
                            onClick={toggleSettings}
                            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 shadow-sm rounded-full transition-colors text-gray-200 dark:text-gray-300"
                            title={t('header.settings')}
                        >
                            <Settings size={24} />
                        </button>

                        {/* Mobile menu button */}
                        <button
                            className="md:hidden p-2"
                            onClick={() => setOpen(!open)}
                        >
                            {open ? <X size={28} /> : <Menu size={28} />}
                        </button>
                    </div>
                </nav>

                {/* Mobile Menu */}
                {open && (
                    <div className="md:hidden bg-white dark:bg-gray-900 border-t dark:border-gray-700 shadow-lg animate-fadeDown">
                        <ul className="flex flex-col py-4 px-6 gap-4 text-gray-700 dark:text-gray-300 font-medium">
                            <li className="hover:text-blue-500 cursor-pointer" onClick={() => handleNavClick('top')}>{t('header.home')}</li>
                            <li className="hover:text-blue-500 cursor-pointer" onClick={() => handleNavClick('summary-section')}>{t('header.data')}</li>
                            <li className="hover:text-blue-500 cursor-pointer" onClick={() => handleNavClick('charts-section')}>{t('header.charts')}</li>
                            <li className="hover:text-blue-500 cursor-pointer" onClick={() => handleNavClick('records-section')}>{t('header.extremes')}</li>
                            <li className="hover:text-blue-500 cursor-pointer" onClick={() => setOpen(false)}>
                                <Link to="/history">{t('header.history')}</Link>
                            </li>
                            <li className="hover:text-blue-500 cursor-pointer text-red-500 font-bold" onClick={() => setOpen(false)}>
                                <Link to="/sql">SQL</Link>
                            </li>
                            <li className="hover:text-blue-500 cursor-pointer text-purple-500 font-bold" onClick={() => setOpen(false)}>
                                <Link to="/ai">{t('header.ai')}</Link>
                            </li>
                        </ul>
                        {lastMessageTime && (
                            <div className="px-6 pb-4 text-center text-sm text-gray-400 dark:text-gray-500 border-t border-gray-100 dark:border-gray-800 pt-4">
                                {t('header.updatedAt')}: {lastMessageTime.toLocaleTimeString('es-ES')}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </header>
    );
}
