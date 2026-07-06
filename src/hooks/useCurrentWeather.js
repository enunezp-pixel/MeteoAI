import { useState, useEffect, useMemo } from 'react';
import { useMqttData } from '../services/Mqtt';
import {
    getWindRotation,
    guessCondition,
    getDailyTemp,
    getDailyTime
} from '../utils/weatherUtils';

export const useCurrentWeather = (initialData, today, e24h) => {
    const { mqttData } = useMqttData();

    // Initialize state with props or null
    const [current, setCurrent] = useState(() => {
        const initial = initialData?.current || initialData;
        return initial ? {
            temp: initial.tempExt,
            windSpeed: initial.velViento_kph || (initial.velViento * 3.6),
            windGust: initial.Rafaga_kph || (initial.Rafaga * 3.6),
            windDir: initial.dirViento,
            appTemp: initial.tempAp,
            radiation: initial.radiacion,
            rainRate: initial.intLluvia,
            rain: initial.lluvia,
            uv: initial.UV,
            humidity: initial.Humedad,
            barometer: initial.barometro,
            dewpoint: initial.ptoRocio,
            tempInt: initial.tempInt,
            extraTemp1: initial.extraTemp1,
            cobertura: initial.cobertura
        } : null;
    });

    // Track daily rain total separately from interval rain
    const [dailyRain, setDailyRain] = useState(0);

    // Sync with initialData (e.g. after fetch)
    useEffect(() => {
        if (initialData) {
            const data = initialData.current || initialData;
            setCurrent({
                temp: data.tempExt,
                windSpeed: data.velViento_kph || (data.velViento * 3.6),
                windGust: data.Rafaga_kph || (data.Rafaga * 3.6),
                windDir: data.dirViento,
                appTemp: data.tempAp,
                radiation: data.radiacion,
                rainRate: data.intLluvia,
                rain: data.lluvia, // interval rain
                uv: data.UV,
                humidity: data.Humedad,
                barometer: data.barometro,
                dewpoint: data.ptoRocio,
                tempInt: data.tempInt,
                extraTemp1: data.extraTemp1,
                cobertura: data.cobertura
            });

            // Set daily rain from current record if available
            if (data.dailyRain_mm !== undefined) setDailyRain(parseFloat(data.dailyRain_mm));
        }
    }, [initialData]);

    // Update from today stats if available
    useEffect(() => {
        // Handle both flat (legacy/internal) and nested (standard API) today stats
        const rainTotal = today?.data?.rain?.total ?? today?.lluvia_sum;
        if (rainTotal !== undefined) {
            setDailyRain(parseFloat(rainTotal));
        }
    }, [today]);

    // Update from MQTT
    useEffect(() => {
        if (mqttData) {
            setCurrent(prev => {
                const updated = { ...prev };

                const parseVal = (val) => {
                    const parsed = parseFloat(val);
                    return isNaN(parsed) ? null : parsed;
                };

                if (mqttData.outTemp_C !== undefined) updated.temp = parseVal(mqttData.outTemp_C);
                if (mqttData.windSpeed_kph !== undefined) updated.windSpeed = parseVal(mqttData.windSpeed_kph);
                if (mqttData.windGust_kph !== undefined) updated.windGust = parseVal(mqttData.windGust_kph);
                if (mqttData.windDir !== undefined) updated.windDir = parseVal(mqttData.windDir);
                if (mqttData.appTemp_C !== undefined) updated.appTemp = parseVal(mqttData.appTemp_C);
                if (mqttData.radiation_Wpm2 !== undefined) updated.radiation = parseVal(mqttData.radiation_Wpm2);
                if (mqttData.rainRate_mm_per_hr !== undefined) updated.rainRate = parseVal(mqttData.rainRate_mm_per_hr);
                if (mqttData.rain_mm !== undefined) updated.rain = parseVal(mqttData.rain_mm);

                // UV can come in different keys
                const uvVal = mqttData.uv !== undefined ? mqttData.uv : mqttData.UV;
                if (uvVal !== undefined) updated.uv = parseVal(uvVal);

                if (mqttData.outHumidity !== undefined) updated.humidity = parseVal(mqttData.outHumidity);
                if (mqttData.barometer_mbar !== undefined) updated.barometer = parseVal(mqttData.barometer_mbar);
                if (mqttData.dewpoint_C !== undefined) updated.dewpoint = parseVal(mqttData.dewpoint_C);
                if (mqttData.inTemp_C !== undefined) updated.tempInt = parseVal(mqttData.inTemp_C);
                if (mqttData.extraTemp1_C !== undefined) updated.extraTemp1 = parseVal(mqttData.extraTemp1_C);

                if (mqttData.cloud_coverage !== undefined) updated.cobertura = parseVal(mqttData.cloud_coverage);

                return updated;
            });

            // Update daily rain from MQTT
            if (mqttData.dailyRain_mm !== undefined) {
                setDailyRain(parseFloat(mqttData.dailyRain_mm));
            }
        }
    }, [mqttData]);

    // Computed UI Values
    const formattedValues = useMemo(() => {
        if (!current) return null;
        return {
            temp: current.temp != null ? Number(current.temp).toFixed(1) : '--',
            windSpeed: current.windSpeed != null ? Number(current.windSpeed).toFixed(0) : '--',
            windGust: current.windGust != null ? Number(current.windGust).toFixed(0) : '--',
            windDir: current.windDir != null ? Number(current.windDir).toFixed(0) : '0',
            appTemp: current.appTemp != null ? Number(current.appTemp).toFixed(1) : '--',
            condition: guessCondition(current),
            windRotation: getWindRotation(current.windDir),
            humidity: current.humidity != null ? Number(current.humidity).toFixed(0) : '--',
            barometer: current.barometer != null ? Number(current.barometer).toFixed(0) : '--',
            // Display Daily Total Rain instead of interval rain
            rain: dailyRain != null ? Number(dailyRain).toFixed(2) : '--',
            rainRate: current.rainRate != null ? Number(current.rainRate).toFixed(1) : '--',
            radiation: current.radiation != null ? Number(current.radiation).toFixed(0) : '--',
            uv: current.uv != null ? Number(current.uv).toFixed(1) : '--',
            dewpoint: current.dewpoint != null ? Number(current.dewpoint).toFixed(1) : '--',
            tempInt: current.tempInt != null ? Number(current.tempInt).toFixed(1) : '--',
            extraTemp1: current.extraTemp1 != null ? Number(current.extraTemp1).toFixed(1) : '--',
            cobertura: current.cobertura != null ? Number(current.cobertura).toFixed(0) : '--'
        };
    }, [current, dailyRain]);

    // Trend Calculation (1h)
    const trend = useMemo(() => {
        let val = '--';
        let direction = 'flat';

        if (e24h && e24h.length >= 12 && current?.temp != null) {
            const pastEntry = e24h[e24h.length - 12];
            const pastTemp = pastEntry?.tempExt ?? pastEntry?.outTemp;
            if (pastTemp != null) {
                const diff = Number(current.temp) - Number(pastTemp);
                val = diff.toFixed(1);
                if (diff > 0) direction = 'up';
                else if (diff < 0) direction = 'down';
            }
        }
        return { value: val, direction };
    }, [current?.temp, e24h]);

    // Daily Stats (Stateful to support MQTT live extreme tracking)
    const [dailyStats, setDailyStats] = useState({
        maxTemp: '--', minTemp: '--', maxTime: '--:--', minTime: '--:--'
    });

    useEffect(() => {
        if (today) {
            setDailyStats({
                maxTemp: getDailyTemp(today, 'max'),
                minTemp: getDailyTemp(today, 'min'),
                maxTime: getDailyTime(today, 'maxtime'),
                minTime: getDailyTime(today, 'mintime')
            });
        }
    }, [today]);

    useEffect(() => {
        if (mqttData?.outTemp_C !== undefined) {
            const currentTemp = parseFloat(mqttData.outTemp_C);
            const nowTime = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

            setDailyStats(prev => {
                let changed = false;
                const newStats = { ...prev };
                if (prev.maxTemp === '--' || currentTemp > parseFloat(prev.maxTemp)) {
                    newStats.maxTemp = currentTemp.toFixed(1);
                    newStats.maxTime = nowTime;
                    changed = true;
                }
                if (prev.minTemp === '--' || currentTemp < parseFloat(prev.minTemp)) {
                    newStats.minTemp = currentTemp.toFixed(1);
                    newStats.minTime = nowTime;
                    changed = true;
                }
                return changed ? newStats : prev;
            });
        }
    }, [mqttData]);

    return { loading: !current, data: formattedValues, trend, dailyStats };
};

