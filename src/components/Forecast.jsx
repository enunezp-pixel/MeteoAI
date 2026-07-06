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
        lastUpdated
    } = useForecast(municipioCode, AEMET_API_KEY);

    // Determines what data to display (ForecastHeader handles toggles)
    const showHourly = viewMode === 'hourly';
    const showDaily = viewMode === 'daily';

    // Check if we have valid data to show for the current mode
    const hasDaily = !!dailyData;
    const hasHourly = !!hourlyData;

    // Loading State
    if (loading && !hasDaily && !hasHourly) {
        return <LoadingForecast message={forecastSource === 'meteogalicia' ? "Cargando MeteoGalicia..." : "Cargando pronóstico..."} />;
    }

    // Error State (Optional: could add a dedicated Error component)
    if (error && !hasDaily) {
        return (
            <div className="p-4 text-center text-red-500 bg-red-50 rounded-lg">
                <p>Error al cargar el pronóstico: {error}</p>
            </div>
        );
    }

    // If we have at least daily data (which contains location info), we render the container
    if (!hasDaily && !hasHourly) return null; // Should not happen if fallback works

    const rawLocationName = dailyData?.location || "Ubicación desconocida";
    const formatLocation = (loc) => loc.replace(/A Coru�a/g, "A Coruña");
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
                <div className="mb-4 text-center md:text-left">
                    <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        {locationName}
                        {forecastSource === 'meteogalicia' && <span className="ml-2 text-xs text-blue-500">(MeteoGalicia)</span>}
                    </span>
                </div>

                {loading && showHourly && !hasHourly ? (
                    <LoadingForecast message="Cargando predicción por horas..." />
                ) : showHourly && hasHourly ? (
                    <HourlyForecast data={hourlyData} />
                ) : (
                    // Default to Daily if not in hourly mode or if hourly data is missing/not supported
                    <DailyForecast data={dailyData.daily} />
                )}
            </div>
        </div>
    );
};

export default Forecast;
