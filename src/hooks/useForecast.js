import { useState, useEffect, useCallback, useRef } from 'react';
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

    // Caché en memoria por proveedor para permitir alternar al instante sin pantallas en blanco
    const sourceCacheRef = useRef({
        aemet: { daily: null, hourly: null, lastUpdated: null },
        meteogalicia: { daily: null, hourly: null, lastUpdated: null }
    });

    const activeSourceRef = useRef(forecastSource);
    activeSourceRef.current = forecastSource;

    const activeMunicipioRef = useRef(municipioCode);

    // Limpiar caché únicamente si cambia el municipio
    useEffect(() => {
        if (activeMunicipioRef.current !== municipioCode) {
            activeMunicipioRef.current = municipioCode;
            sourceCacheRef.current = {
                aemet: { daily: null, hourly: null, lastUpdated: null },
                meteogalicia: { daily: null, hourly: null, lastUpdated: null }
            };
            setDailyData(null);
            setHourlyData(null);
        }
    }, [municipioCode]);

    // Evitar peticiones concurrentes idénticas
    const fetchingRef = useRef(new Set());

    const fetchData = useCallback(async (source, mode, force = false) => {
        const requestKey = `${municipioCode}_${source}_${mode}`;
        if (fetchingRef.current.has(requestKey)) {
            return;
        }

        fetchingRef.current.add(requestKey);
        if (activeSourceRef.current === source) {
            setLoading(true);
            setError(null);
        }

        try {
            if (source === 'meteogalicia') {
                const data = await fetchMeteoGaliciaData(municipioCode);
                const now = new Date();
                sourceCacheRef.current.meteogalicia.daily = data;
                sourceCacheRef.current.meteogalicia.lastUpdated = now;

                if (activeSourceRef.current === 'meteogalicia') {
                    setDailyData(data);
                    setHourlyData(null);
                    setLastUpdated(now);
                    setError(null);
                }
            } else {
                // AEMET
                const data = await fetchAemetForecast(municipioCode, mode, apiKey, force);
                const now = new Date();
                if (mode === 'hourly') {
                    sourceCacheRef.current.aemet.hourly = data;
                } else {
                    sourceCacheRef.current.aemet.daily = data;
                }
                sourceCacheRef.current.aemet.lastUpdated = now;

                if (activeSourceRef.current === 'aemet') {
                    if (mode === 'hourly') {
                        setHourlyData(data);
                    } else {
                        setDailyData(data);
                    }
                    setLastUpdated(now);
                    setError(null);
                }
            }
        } catch (err) {
            console.error(`Error fetching forecast (${source} - ${mode}):`, err);
            if (activeSourceRef.current === source) {
                setError(err.message || 'Error al obtener la previsión');
                // Fallback para vista diaria si no tenemos ningún dato
                if (mode === 'daily') {
                    const fallback = getFallbackData(municipioCode);
                    if (!sourceCacheRef.current[source].daily) {
                        sourceCacheRef.current[source].daily = fallback;
                    }
                    setDailyData(prev => prev || fallback);
                }
            }
        } finally {
            fetchingRef.current.delete(requestKey);
            if (activeSourceRef.current === source) {
                setLoading(false);
            }
        }
    }, [municipioCode, apiKey]);

    // Cuando cambia la fuente seleccionada (AEMET <-> MeteoGalicia)
    useEffect(() => {
        const cached = sourceCacheRef.current[forecastSource];
        setError(null);

        if (forecastSource === 'meteogalicia') {
            if (viewMode === 'hourly') {
                setViewMode('daily');
            }
            if (cached.daily) {
                setDailyData(cached.daily);
                setHourlyData(null);
                setLastUpdated(cached.lastUpdated);
                setLoading(false);
            } else {
                fetchData('meteogalicia', 'daily');
            }
        } else {
            // AEMET
            if (cached.daily) {
                setDailyData(cached.daily);
                setHourlyData(cached.hourly);
                setLastUpdated(cached.lastUpdated);
                setLoading(false);
            } else {
                fetchData('aemet', 'daily');
            }

            if (viewMode === 'hourly' && !cached.hourly) {
                fetchData('aemet', 'hourly');
            }
        }
    }, [forecastSource, fetchData]);

    // Cuando cambia viewMode
    useEffect(() => {
        if (viewMode === 'hourly') {
            if (forecastSource === 'aemet') {
                const cachedHourly = sourceCacheRef.current.aemet.hourly;
                if (cachedHourly && cachedHourly.length > 0) {
                    setHourlyData(cachedHourly);
                    setLoading(false);
                } else {
                    fetchData('aemet', 'hourly');
                }
            }
        } else if (viewMode === 'daily') {
            const cachedDaily = sourceCacheRef.current[forecastSource].daily;
            if (cachedDaily) {
                setDailyData(cachedDaily);
            } else {
                fetchData(forecastSource, 'daily');
            }
        }
    }, [viewMode, forecastSource, fetchData]);

    // Auto-refresco cada hora
    useEffect(() => {
        const intervalId = setInterval(() => {
            fetchData(forecastSource, viewMode, true);
        }, 3600000);

        return () => clearInterval(intervalId);
    }, [forecastSource, viewMode, fetchData]);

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
        refresh: () => fetchData(forecastSource, viewMode, true)
    };
};
