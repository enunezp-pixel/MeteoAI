import React from 'react';
import { useCurrentWeather } from '../hooks/useCurrentWeather';
import SunCalc from 'suncalc';
import { useTranslation } from 'react-i18next';


export default function CurrentConditions({ data, today, e24h }) {
    const { t } = useTranslation();
    const { loading, data: weather } = useCurrentWeather(data, today, e24h);

    if (loading || !weather) {
        return (
            <div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 animate-pulse">
                <div className="text-center text-gray-500 dark:text-gray-400">
                    {t('conditions.loading')}
                </div>
            </div>
        );
    }

    const {
        humidity: Humedad,
        barometer: Barometro,
        rain: Lluvia,
        radiation: Radiacion,
        dewpoint: PuntodeRocio,
        tempInt: Abajo,
        extraTemp1: Arriba,
        rainRate: Rainrate,
        cobertura: Cobertura,
        windDir: dirViento
    } = weather;

    // --- CÁLCULO DE RADIACIÓN MÁXIMA TEÓRICA ---
    // Se calcula en cada render para asegurar que siempre tenemos valor
    const LAT = 42.8002;
    const LON = -8.63527;
    const now = new Date();
    const sunPos = SunCalc.getPosition(now, LAT, LON);
    const altitude = sunPos.altitude;
    let computedMaxRad = 0;
    if (altitude > 0) {
        computedMaxRad = (1100 * Math.sin(altitude));
    }
    const MaxRad = computedMaxRad.toFixed(0);

    // Manual calculation logic removed - now using backend provided Cobertura


    return (
        <div className="w-full">

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {/* Humedad */}
                <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-center">
                    <div className="text-sm text-gray-600 dark:text-gray-300 mb-1">{t('conditions.humidity')}</div>
                    <div className="flex flex-col items-center"> {/* Cambiado a columna */}
                        <span className="text-2xl font-bold text-blue-600 dark:text-blue-300">{Humedad}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">%</span>
                    </div>
                </div>

                {/* Radiación */}
                <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg  text-center">
                    <div className="text-sm text-gray-900 dark:text-gray-300 mb-1">Radiación</div>
                    <div className="flex flex-col items-center">
                        <span className="text-2xl font-bold text-purple-600 dark:text-purple-300 pl-3">{Radiacion}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">W/m²</span>
                    </div>
                </div>

                {/* Punto de Rocío */}
                <div className="p-3 bg-cyan-50 dark:bg-cyan-900/20 rounded-lg text-center">
                    <div className="text-sm text-gray-600 dark:text-gray-300 mb-1">{t('conditions.dewPoint')}</div>
                    <div className="flex flex-col items-center">
                        <span className="text-2xl font-bold text-cyan-600 dark:text-cyan-300">{PuntodeRocio}</span>
                        <span className="ml-1 text-sm text-gray-500 dark:text-gray-400">°C</span>
                    </div>
                </div>

                {/* Lluvia */}
                <div className="p-3 bg-sky-50 dark:bg-sky-900/20 rounded-lg text-center">
                    <div className="text-sm text-gray-600 dark:text-gray-300 mb-1">{t('conditions.rain')}</div>
                    <div className="space-y-1">
                        {/* Lluvia acumulada */}
                        <div className="flex items-baseline justify-center">
                            <span className="text-xl font-bold text-sky-600 dark:text-sky-300 pl-2">{Lluvia}</span>
                            <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">mm</span>
                        </div>
                        {/* Tasa de lluvia */}
                        <div className="flex items-baseline justify-center">
                            <span className="text-lg font-bold text-sky-600 dark:text-sky-300 pl-2">{Rainrate}</span>
                            <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">mm/h</span>
                        </div>
                    </div>
                </div>

                {/* Radiación */}
                <div className="p-3 bg-cyan-50 dark:bg-cyan-900/20 rounded-lg text-center">
                    <div className="text-sm text-gray-600 dark:text-gray-300 mb-1">{t('conditions.cloudCover')}</div>
                    <div className="flex flex-col items-center">
                        <span className="text-2xl font-bold text-cyan-600 dark:text-cyan-300">{Cobertura}</span>
                        <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">%</span>
                    </div>
                </div>
                {/* Interior */}
                <div className="p-3 bg-sky-50 dark:bg-sky-900/20 rounded-lg text-center">
                    <div className="text-sm text-gray-600 dark:text-gray-300 mb-1">{t('conditions.indoor')}</div>
                    <div className="space-y-1">
                        {/* Lluvia acumulada */}
                        <div className="flex items-baseline justify-center">
                            <span className="text-xl font-bold text-sky-600 dark:text-sky-300">{Abajo}</span>
                            <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">ºC</span>
                        </div>

                        <div className="flex items-baseline justify-center">
                            <span className="text-lg font-bold text-sky-600 dark:text-sky-300">{Arriba}</span>
                            <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">ºC</span>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
