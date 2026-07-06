import { useEffect, useState } from "react";
import {
    getCurrent, getDay, get24h,
    getWeek,
    getMonth,
    getYear,
    getAllTime,
    getHistorica,
    getConfig
} from "../services/weewxAPI";

export default function useWeewx() {
    // Critical Data (Current conditions & Today)
    const [current, setCurrent] = useState(null);
    const [today, setToday] = useState(null);
    const [e24h, set24h] = useState(null); // Last 24h for default chart
    const [config, setConfig] = useState(null);

    // Secondary Data (Stats)
    const [week, setWeek] = useState(null);
    const [month, setMonth] = useState(null);
    const [year, setYear] = useState(null);
    const [alltime, setAllTime] = useState(null);
    const [historica, setHistorica] = useState(null);



    const [loading, setLoading] = useState(true); // Critical loading state
    const [error, setError] = useState(null);

    useEffect(() => {
        let mounted = true;

        async function loadCritical() {
            try {
                setLoading(true);
                // 1. Fetch Critical Data (Fastest & Most Important)
                // get24h is included because it populates the main chart on load.
                const [c, d, last24, cfg] = await Promise.all([
                    getCurrent(),
                    getDay(),
                    get24h(),
                    getConfig()
                ]);

                if (mounted) {
                    // Logic to unwrap Current
                    if (c && c.current) setCurrent(c.current);
                    else setCurrent(c || getFallbackCurrent());

                    setToday(d || getFallbackToday());

                    // Logic to unwrap 24h
                    let v_data = last24;
                    if (!Array.isArray(last24) && last24) {
                        if (Array.isArray(last24.last_24h)) v_data = last24.last_24h;
                    }
                    set24h(v_data || []);
                    setConfig(cfg);
                    setLoading(false); // Critical load done, UI shows up
                }

                // 2. Fetch Secondary/Heavy Data (Background)
                if (mounted) loadBackgroundData();

            } catch (err) {
                console.error("Error loading critical WeeWX data:", err);
                if (mounted) {
                    setError(err.message);
                    setLoading(false);
                    // Fallbacks to prevent crash
                    setCurrent(getFallbackCurrent());
                    setToday(getFallbackToday());
                }
            }
        }

        async function loadBackgroundData() {
            // Load stats first
            try {
                const [w, m, y, at, h] = await Promise.all([
                    getWeek(), getMonth(), getYear(), getAllTime(), getHistorica()
                ]);
                if (mounted) {
                    setWeek(w);
                    setMonth(m);
                    setYear(y);
                    setAllTime(at);
                    if (h && Array.isArray(h) && h.length > 0) setHistorica(h[0]);
                }
            } catch (e) {
                console.warn("Background Stats Load Error:", e);
            }


        }

        loadCritical();

        return () => { mounted = false; };
    }, []);

    return {
        current,
        today,
        week,
        month,
        year,
        alltime,
        historica,
        e24h,
        config,
        loading,
        error
    };
}

// Fallbacks (kept from original)
function getFallbackCurrent() {
    return {
        dateTime: new Date().toISOString(),
        tempExt: 0, Humedad: 0, barometro: 0, velViento: 0, windDir: 0,
        intLluvia: 0, lluvia: 0, radiacion: 0, UV: 0, tempInt: 0, ptoRocio: 0
    };
}
function getFallbackToday() { return { temperatures: { max: 0, min: 0, avg: 0 }, wind: {}, rain: {} }; }
