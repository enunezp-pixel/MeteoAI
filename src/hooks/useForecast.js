import { useState, useEffect, useCallback } from 'react';
import { fetchMeteoGaliciaData } from '../utils/meteogaliciaUtils';
import { fetchAemetForecast } from '../utils/aemetUtils';
import { formatDate } from '../utils/weatherUtils';

const getFallbackData = (code) => {
    const fallbackData = {
        '15002': {
            location: "A Coruña, Galicia",
            current: {
                temp: 16.5,
                condition: "Nublado",
                icon: "cloud",
                high: 18,
                low: 14,
                humidity: 85,
                wind: 25,
                pressure: 1012,
                rain: 1.2
            },
            daily: [
                { day: "Hoy", date: formatDate(new Date()), high: 18, low: 14, condition: "Nublado", icon: "cloud", pop: 40, wind: 25, humidity: 85, rain: 1.2 },
                { day: "Mañana", date: formatDate(new Date(Date.now() + 86400000)), high: 17, low: 13, condition: "Lluvia", icon: "cloud-rain", pop: 80, wind: 20, humidity: 80, rain: 5.0 },
                { day: "Mié", date: formatDate(new Date(Date.now() + 172800000)), high: 19, low: 15, condition: "Intervalos nubosos", icon: "cloud-sun", pop: 20, wind: 15, humidity: 75, rain: 0.5 },
                { day: "Jue", date: formatDate(new Date(Date.now() + 259200000)), high: 20, low: 16, condition: "Soleado", icon: "sun", pop: 10, wind: 12, humidity: 70, rain: 0 },
                { day: "Vie", date: formatDate(new Date(Date.now() + 345600000)), high: 21, low: 16, condition: "Despejado", icon: "sun", pop: 5, wind: 10, humidity: 65, rain: 0 }
            ]
        }
    };

    return fallbackData[code] || fallbackData['15002'];
};

export const useForecast = (municipioCode, apiKey) => {
    const [viewMode, setViewMode] = useState('daily');
    const [forecastSource, setForecastSource] = useState('aemet');
    const [dailyData, setDailyData] = useState(null);
    const [hourlyData, setHourlyData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [lastUpdated, setLastUpdated] = useState(null);

    const fetchData = useCallback(async (mode) => {
        setLoading(true);
        setError(null);

        try {
            if (forecastSource === 'meteogalicia') {
                const data = await fetchMeteoGaliciaData(municipioCode);
                setDailyData(data);
                // MeteoGalicia doesn't support hourly in this endpoint
                setHourlyData(null);
            } else {
                // AEMET Logic
                const data = await fetchAemetForecast(municipioCode, mode, apiKey);
                if (mode === 'hourly') {
                    setHourlyData(data);
                } else {
                    setDailyData(data);
                }
            }
            setLastUpdated(new Date());
        } catch (err) {
            console.error('Error fetching forecast:', err);
            setError(err.message);
            // Fallback for daily view if error and we don't have data
            if (mode === 'daily' && !dailyData) {
                setDailyData(getFallbackData(municipioCode));
            }
        } finally {
            setLoading(false);
        }
    }, [municipioCode, forecastSource, apiKey]); // dependencies for fetchData

    // Initial Fetch & Source Change & Auto-Refresh
    useEffect(() => {
        setDailyData(null);
        setHourlyData(null);
        fetchData(viewMode);

        const intervalId = setInterval(() => {
            fetchData(viewMode);
        }, 3600000); // Update every hour

        return () => clearInterval(intervalId);
    }, [municipioCode, forecastSource, fetchData]); // viewMode is not here to avoid double fetch if we switch viewMode but want to preserve other data? 
    // Actually, if we switch to hourly, we DO need to fetch hourly data if we don't have it.

    // View Mode Change Effect
    useEffect(() => {
        if (viewMode === 'hourly' && !hourlyData && forecastSource === 'aemet') {
            fetchData('hourly');
        } else if (viewMode === 'daily' && !dailyData) {
            // Usually we have daily data, but just in case
            fetchData('daily');
        }
    }, [viewMode, hourlyData, dailyData, forecastSource, fetchData]);

    return {
        viewMode,
        setViewMode,
        forecastSource,
        setForecastSource,
        dailyData,
        hourlyData,
        loading,
        error,
        lastUpdated,
        refresh: () => fetchData(viewMode)
    };
};
