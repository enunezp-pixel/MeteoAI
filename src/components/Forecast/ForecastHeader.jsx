import React from 'react';

const ForecastHeader = ({ forecastSource, setForecastSource, viewMode, setViewMode, lastUpdated }) => {
    return (
        <div className="p-4 md:p-6 bg-white dark:bg-gray-900/50 w-full flex flex-col md:flex-row justify-between items-center border-b border-gray-100 dark:border-gray-700 gap-4">
            <div className="flex flex-col items-start gap-2">
                <div className="flex items-baseline gap-3">
                    <h3 className="text-xl md:text-2xl font-semibold text-gray-700 dark:text-gray-200">
                        Pronóstico
                    </h3>
                    {lastUpdated && (
                        <span className="text-xs text-gray-400 font-medium">
                            Act: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    )}
                </div>
                <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
                    <button
                        onClick={() => setForecastSource('aemet')}
                        className={`px-3 py-1 rounded-md transition-colors duration-200 ${forecastSource === 'aemet' ? 'bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-600 text-white' : 'bg-gray-800 dark:bg-gray-800 text-gray-200 dark:text-gray-200 border-2 border-gray-600 dark:border-gray-600 hover:border-blue-500 hover:bg-gray-700 dark:hover:bg-gray-700 shadow-sm'}`}
                    >
                        AEMET
                    </button>
                    <button
                        onClick={() => {
                            setForecastSource('meteogalicia');
                            setViewMode('daily'); // Force daily
                        }}
                        className={`px-3 py-1 rounded-md transition-colors duration-200 ${forecastSource === 'meteogalicia' ? 'bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-600 text-white' : 'bg-gray-800 dark:bg-gray-800 text-gray-200 dark:text-gray-200 border-2 border-gray-600 dark:border-gray-600 hover:border-blue-500 hover:bg-gray-700 dark:hover:bg-gray-700 shadow-sm'}`}
                    >
                        MeteoGalicia
                    </button>
                </div>
            </div>

            <div className="flex gap-2">
                <button
                    onClick={() => setViewMode('daily')}
                    className={`py-1.5 px-4 text-sm font-semibold rounded-xl transition-all duration-300 ${viewMode === 'daily'
                        ? 'bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-600 text-white shadow-lg hover:shadow-xl'
                        : 'bg-gray-800 dark:bg-gray-800 text-gray-200 dark:text-gray-200 border-2 border-gray-600 dark:border-gray-600 hover:border-blue-500 hover:bg-gray-700 dark:hover:bg-gray-700 shadow-sm'}`}
                >
                    7 Días
                </button>
                <button
                    onClick={() => setViewMode('hourly')}
                    disabled={forecastSource === 'meteogalicia'}
                    title={forecastSource === 'meteogalicia' ? "No disponible para MeteoGalicia" : ""}
                    className={`py-1.5 px-4 text-sm font-semibold rounded-xl transition-all duration-300 ${viewMode === 'hourly'
                        ? 'bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-600 text-white shadow-lg hover:shadow-xl'
                        : 'bg-gray-800 dark:bg-gray-800 text-gray-200 dark:text-gray-200 border-2 border-gray-600 dark:border-gray-600 hover:border-blue-500 hover:bg-gray-700 dark:hover:bg-gray-700 shadow-sm'} ${forecastSource === 'meteogalicia' ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                    Por Horas
                </button>
            </div>
        </div>
    );
};

export default ForecastHeader;
