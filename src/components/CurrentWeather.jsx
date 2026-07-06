import React from 'react';
import { CloudRain, Sun, Cloud, CloudSun, Wind, Droplets, ArrowUp, ArrowDown } from 'lucide-react';
import { useCurrentWeather } from '../hooks/useCurrentWeather';
import { CardSkeleton } from './SkeletonLoader';
import { CONFIG } from '../config';
import { useTranslation } from 'react-i18next'; // Import i18n hook

// Componente de Icono de Clima unificado
const WeatherIcon = ({ condition, className = "w-full h-full" }) => {
    switch (condition) {
        case 'rain':
            return <CloudRain className={`${className} text-blue-400 dark:text-blue-300`} />;
        case 'clear':
            return <Sun className={`${className} text-yellow-500`} />;
        case 'cloudy':
            return <Cloud className={`${className} text-gray-400 dark:text-gray-300`} />;
        default:
            return <CloudSun className={`${className} text-gray-400 dark:text-gray-300`} />;
    }
};

const getTempColor = (temp) => {
    const t = parseFloat(temp);
    if (isNaN(t)) return 'text-gray-500';
    if (t <= 0) return 'text-blue-600 dark:text-blue-400';
    if (t <= 5) return 'text-blue-500 dark:text-blue-300';
    if (t <= 10) return 'text-indigo-500 dark:text-indigo-400';
    if (t <= 15) return 'text-green-600 dark:text-green-400';
    if (t <= 20) return 'text-yellow-500 dark:text-yellow-400';
    if (t <= 25) return 'text-orange-500 dark:text-orange-400';
    return 'text-red-500 dark:text-red-400';
};

const TrendIndicator = ({ trend }) => {
    if (trend.value === '--' || parseFloat(trend.value) === 0) return null;
    const isUp = trend.direction === 'up';
    const ColorClass = isUp ? 'text-green-500' : 'text-red-500';
    const Icon = isUp ? ArrowUp : ArrowDown;

    return (
        <span className={`flex items-center gap-0.5 ml-1 ${ColorClass} text-xs font-bold`}>
            <Icon size={12} />
            {Math.abs(trend.value)}°C/h
        </span>
    );
};

export default function CurrentWeather({ data, today, e24h }) {
    const { t } = useTranslation(); // Init i18n
    const { loading, data: weather, trend, dailyStats } = useCurrentWeather(data, today, e24h);

    if (loading || !weather) {
        return <CardSkeleton />;
    }

    const { temp, appTemp, condition, windRotation } = weather;
    const tempColor = getTempColor(temp);

    const getConditionText = (condition) => {
        switch (condition) {
            case 'rain': return t('weather.rain');
            case 'cloudy': return t('weather.cloudy');
            case 'clear': return t('weather.clear');
            default: return t('weather.partlyCloudy');
        }
    };

    return (
        <div className="w-full">
            {/* Sección superior: Icono, Temperatura, Percepción, Tendencia, Máx/Mín */}
            <div className="grid grid-cols-2 gap-2 md:gap-4 mb-1 pb-4 md:pb-6 border-b border-gray-200 dark:border-gray-700">

                {/* Columna Izquierda Superior (Icono y Banco de Niebla) */}
                <div className="flex flex-col items-center justify-start pr-2">
                    <div className="w-24 h-24 mb-1 shrink-0">
                        <WeatherIcon condition={condition} />
                    </div>
                    <div className="text-base text-gray-600 dark:text-gray-300 font-medium text-center">{getConditionText(condition)}</div>
                    <div className="text-xs text-green-600 dark:text-green-400 font-bold mt-1">{t('weather.aqi')}: {CONFIG.ui.aqi.value} ({CONFIG.ui.aqi.label})</div>
                    <div className="text-xs text-green-600 dark:text-green-400 mt-0.5 font-medium">{CONFIG.station.name}</div>
                </div>

                {/* Columna Derecha Superior (Temperatura, Percepción, Tendencia, Máx/Mín) */}
                <div className="flex flex-col pl-2 md:pl-4 justify-center">
                    <div className={`text-4xl md:text-5xl lg:text-6xl font-extrabold leading-none tracking-tight ${tempColor}`}>
                        {temp}<span className="text-2xl md:text-3xl lg:text-4xl align-top">°C</span>
                    </div>
                    <div className="text-gray-500 dark:text-gray-400 mt-2 font-medium">{t('weather.feelsLike')}: {appTemp}°C</div>
                    <div className="text-gray-400 dark:text-gray-500 text-xs mt-0.5 flex items-center gap-1">
                        <span>{t('weather.trend')}:</span>
                        <TrendIndicator trend={trend} />
                        {(trend.value === '--' || parseFloat(trend.value) === 0) && (
                            <span>{trend.value} °C/h</span>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                        <div className="text-gray-500 dark:text-gray-400 text-xs">
                            <span className="uppercase tracking-wider opacity-75">{t('weather.max')}</span><br />
                            <b className="text-gray-800 dark:text-white text-sm">{dailyStats.maxTemp || '--'}°C</b><br />
                            <span className="opacity-75">({dailyStats.maxTime || '--'})</span>
                        </div>
                        <div className="text-gray-500 dark:text-gray-400 text-xs pl-3 border-l border-gray-200 dark:border-gray-700">
                            <span className="uppercase tracking-wider opacity-75">{t('weather.min')}</span><br />
                            <b className="text-gray-800 dark:text-white text-sm">{dailyStats.minTemp || '--'}°C</b><br />
                            <span className="opacity-75">({dailyStats.minTime || '--'})</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
