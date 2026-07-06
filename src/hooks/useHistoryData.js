import { useState, useEffect } from "react";
import { getHistory, getFullHistorySummary, getAnnualHistory } from "../services/weewxAPI";
import { processHistoryData } from "../utils/weatherUtils";

export const useMonthlyHistory = (year, month) => {
    const [data, setData] = useState(null);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchMonthlyData = async () => {
        setLoading(true);
        setError(null);
        setData(null);
        setSummary(null);
        try {
            const result = await getHistory(year, month);
            if (Array.isArray(result)) {
                const { processed, calculatedSummary } = processHistoryData(result, month);
                setData(processed);
                setSummary(calculatedSummary);
            } else {
                setError("Formato de datos incorrecto");
            }
        } catch (err) {
            console.error(err);
            const errorMsg = err.code === 'ECONNABORTED'
                ? 'Tiempo de espera agotado. El servidor puede estar lento.'
                : `Error: ${err.message}. ${err.response ? 'Status: ' + err.response.status : ''}`;
            setError(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    // Load on mount or when year/month changes
    useEffect(() => {
        fetchMonthlyData();
    }, [year, month]);

    return { data, summary, loading, error, refetch: fetchMonthlyData };
};

export const useComparisonData = (activeTab) => {
    const [data, setData] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [hasLoaded, setHasLoaded] = useState(false);

    const fetchComparison = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await getFullHistorySummary();
            const apiData = Array.isArray(res) ? res : (res?.data || []);

            const grouped = {};
            for (let i = 1; i <= 12; i++) grouped[i] = [];

            apiData.forEach(row => {
                const m = parseInt(row.month);
                if (m >= 1 && m <= 12) {
                    // Map Spanish keys to keys expected by ComparisonTable
                    grouped[m].push({
                        ...row,
                        avgTemp: row.tempExt,
                        maxTemp: row.tempExt_max,
                        minTemp: row.tempExt_min,
                        meanMax: row.meanMax,
                        meanMin: row.meanMin,
                        totalRain: row.lluvia,
                        rainDays: row.diasLluvia,
                        maxGust: row.Rafaga,
                        avgPressure: row.barometro,
                        daysOverThreshold: row.daysOverThreshold
                    });
                }
            });
            setData(grouped);
            setHasLoaded(true);
        } catch (e) {
            const errorMsg = e.code === 'ECONNABORTED'
                ? 'Tiempo de espera agotado. El servidor puede estar lento.'
                : (e.message || "Error al cargar datos");
            setError(errorMsg);
            console.error("Error loading comparison data:", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === "comparacion" && !hasLoaded && !loading) {
            fetchComparison();
        }
    }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

    return { data, loading, error, refetch: fetchComparison };
};

export const useAnnualData = (activeTab) => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [hasLoaded, setHasLoaded] = useState(false);

    const fetchAnnual = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await getAnnualHistory();
            // Map Spanish keys to keys expected by AnnualTable
            const mapped = (res || []).map(row => ({
                ...row,
                avgTemp: row.tempExt,
                maxTemp: row.tempExt_max,
                minTemp: row.tempExt_min,
                meanMax: row.meanMax,
                meanMin: row.meanMin,
                totalRain: row.lluvia,
                rainDays: row.diasLluvia,
                maxGust: row.Rafaga,
                avgPressure: row.barometro,
                daysOverThreshold: row.daysOverThreshold
            }));
            setData(mapped);
            setHasLoaded(true);
        } catch (e) {
            const errorMsg = e.code === 'ECONNABORTED'
                ? 'Tiempo de espera agotado. El servidor puede estar lento.'
                : (e.message || "Error al cargar datos");
            setError(errorMsg);
            console.error("Error loading annual data:", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === "anual" && !hasLoaded && !loading) {
            fetchAnnual();
        }
    }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

    return { data, loading, error, refetch: fetchAnnual };
};
