import React from 'react';
import { useSettings } from '../context/SettingsContext';
import { useForecast } from '../hooks/useForecast';
import ForecastHeader from './Forecast/ForecastHeader';
import DailyForecast from './Forecast/DailyForecast';
import HourlyForecast from './Forecast/HourlyForecast';
import LoadingForecast from './Forecast/LoadingForecast';

const Forecast = () => {
    const { settings } = useSettings();
    const municipioCode = settings.locationCode;
    const AEMET_API_KEY = import.meta.env.VITE_AEMET_API_KEY;

    const {
        viewMode,
        setViewMode,
        forecastSource,
        setForecastSource,
        dailyData,
        hourlyData,
        loading,
        error,
        lastUpdated,
        refresh
    } = useForecast(municipioCode, AEMET_API_KEY);

    const showHourly = viewMode === 'hourly';
    const showDaily = viewMode === 'daily';

    const hasDaily = !!dailyData && Array.isArray(dailyData.daily) && dailyData.daily.length > 0;
    const hasHourly = !!hourlyData && Array.isArray(hourlyData) && hourlyData.length > 0;

    const rawLocationName = dailyData?.location || (forecastSource === 'meteogalicia' ? "Galicia" : settings.locationName || "Ubicación");
    const formatLocation = (loc) => loc.replace(/A Corua/g, "A Coruña");
    const locationName = formatLocation(rawLocationName);

    return (
        <div className="w-full mx-auto bg-gray-50 dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden mb-2 font-sans transition-all">
            <ForecastHeader
                forecastSource={forecastSource}
                setForecastSource={setForecastSource}
                viewMode={viewMode}
                setViewMode={setViewMode}
                lastUpdated={lastUpdated}
            />

            <div className="p-4 md:p-6 bg-white dark:bg-gray-900/50 w-full min-h-[300px]">
                {/* Location Info sub-header */}
                <div className="mb-4 text-center md:text-left flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        {locationName}
                        {forecastSource === 'meteogalicia' && <span className="ml-2 text-xs font-semibold text-blue-500 dark:text-blue-400">(MeteoGalicia)</span>}
                        {forecastSource === 'aemet' && <span className="ml-2 text-xs font-semibold text-amber-500 dark:text-amber-400">(AEMET)</span>}
                    </span>
                    {loading && (
                        <span className="text-xs text-blue-500 dark:text-blue-400 animate-pulse font-medium">
                            Actualizando...
                        </span>
                    )}
                </div>

                {/* Si no hay datos y está cargando */}
                {loading && !hasDaily && !hasHourly ? (
                    <LoadingForecast message={forecastSource === 'meteogalicia' ? "Cargando MeteoGalicia..." : "Cargando pronóstico..."} />
                ) : error && !hasDaily && !hasHourly ? (
                    /* Si falló y no hay datos de fallback */
                    <div className="p-6 text-center text-red-500 bg-red-50 dark:bg-red-900/20 rounded-xl my-4">
                        <p className="font-semibold mb-2">Error al cargar el pronóstico</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">{error}</p>
                        <button
                            onClick={() => refresh()}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-all shadow-md"
                        >
                            Reintentar
                        </button>
                    </div>
                ) : showHourly ? (
                    /* Vista por horas */
                    loading && !hasHourly ? (
                        <LoadingForecast message="Cargando predicción por horas..." />
                    ) : hasHourly ? (
                        <HourlyForecast data={hourlyData} />
                    ) : (
                        <div className="p-6 text-center bg-gray-50 dark:bg-gray-800 rounded-xl my-4 border border-gray-200 dark:border-gray-700">
                            <p className="font-medium text-gray-700 dark:text-gray-200 mb-2">
                                {error ? `No se pudo obtener la predicción horaria: ${error}` : "Predicción horaria no disponible temporalmente"}
                            </p>
                            <div className="flex justify-center gap-3 mt-4">
                                <button
                                    onClick={() => refresh()}
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-all shadow-md"
                                >
                                    Reintentar por horas
                                </button>
                                <button
                                    onClick={() => setViewMode('daily')}
                                    className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-lg text-sm font-medium transition-all"
                                >
                                    Ver 7 días
                                </button>
                            </div>
                        </div>
                    )
                ) : (
                    /* Vista diaria */
                    hasDaily ? (
                        <DailyForecast data={dailyData.daily} />
                    ) : (
                        <LoadingForecast message="Cargando pronóstico diario..." />
                    )
                )}
            </div>
        </div>
    );
};

export default Forecast;
