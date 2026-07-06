import { useState, useEffect } from 'react';
import { useMqttData } from '../services/Mqtt';

const normalizeStats = (data) => {
    if (!data) return null;
    if (data.data) return data; // Already nested

    // It's flat, nest it
    return {
        data: {
            temperatures: {
                max: data.tempExt_max ?? data.outTemp_max,
                maxtime: data.maxtime,
                min: data.tempExt_min ?? data.outTemp_min,
                mintime: data.mintime,
                avg: data.tempExt_avg,
                historical_avg: data.historical_avg ?? data.temperatures?.historical_avg,
                mean_max: data.outTemp_mean_max,
                mean_min: data.outTemp_mean_min
            },
            wind: {
                max_gust: data.Rafaga_max ?? data.windGust_max,
                wmaxtime: data.wmaxtime,
                avg_speed: data.velViento_avg ?? data.windSpeed_avg
            },
            rain: {
                total: data.lluvia_sum ?? data.rain_sum,
                max_rate: data.intLluvia_max ?? data.rainRate_max,
                rmaxtime: data.rmaxtime,
                diasLluvia: data.diasLluvia,
                ultimaLluvia: data.ultimaLluvia
            },
            radiation: {
                hours: data.horasSol_sum ?? data.radiation?.hours
            }
        }
    };
};

export const useLiveSummary = (initialToday) => {
    const { mqttData } = useMqttData();
    const [liveToday, setLiveToday] = useState(() => normalizeStats(initialToday));

    // Sync with props
    useEffect(() => {
        if (initialToday) {
            setLiveToday(normalizeStats(initialToday));
        }
    }, [initialToday]);

    // Update with MQTT
    useEffect(() => {
        if (mqttData && liveToday?.data) {
            setLiveToday(prev => {
                if (!prev || !prev.data) return prev;

                const newData = { ...prev };
                const temps = { ...prev.data.temperatures };
                const wind = { ...prev.data.wind };
                const rain = { ...prev.data.rain };

                const currentTemp = parseFloat(mqttData.outTemp_C);
                const currentGust = parseFloat(mqttData.windGust_kph);
                const currentRainRate = parseFloat(mqttData.rainRate_mm_per_hr);
                const dayRain = parseFloat(mqttData.rain_mm);

                let changed = false;

                const nowTime = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

                // Update Max Temp
                if (!isNaN(currentTemp) && (temps.max === undefined || currentTemp > temps.max)) {
                    temps.max = currentTemp;
                    temps.maxtime = nowTime;
                    changed = true;
                }
                // Update Min Temp
                if (!isNaN(currentTemp) && (temps.min === undefined || currentTemp < temps.min)) {
                    temps.min = currentTemp;
                    temps.mintime = nowTime;
                    changed = true;
                }

                // Update Wind
                if (!isNaN(currentGust) && (wind.max_gust === undefined || currentGust > wind.max_gust)) {
                    wind.max_gust = currentGust;
                    wind.wmaxtime = nowTime;
                    changed = true;
                }

                // Update Rain Rate
                if (!isNaN(currentRainRate) && (rain.max_rate === undefined || currentRainRate > rain.max_rate)) {
                    rain.max_rate = currentRainRate;
                    rain.rmaxtime = nowTime;
                    changed = true;
                }

                // Update Total Rain
                if (!isNaN(dayRain)) {
                    rain.total = parseFloat(mqttData.dailyRain_mm || dayRain);
                    changed = true;
                }

                if (changed) {
                    return {
                        ...prev,
                        data: {
                            ...prev.data,
                            temperatures: temps,
                            wind: wind,
                            rain: rain
                        }
                    };
                }
                return prev;
            });
        }
    }, [mqttData]);

    return liveToday;
};

export const useLiveMonthSummary = (initialMonth, initialToday) => {
    const { mqttData } = useMqttData();
    const [liveMonth, setLiveMonth] = useState(() => normalizeStats(initialMonth));

    // Sync with props
    useEffect(() => {
        if (initialMonth) {
            setLiveMonth(normalizeStats(initialMonth));
        }
    }, [initialMonth]);

    // Update with MQTT
    useEffect(() => {
        if (mqttData && liveMonth?.data && initialToday?.data) {
            setLiveMonth(prev => {
                if (!prev || !prev.data) return prev;

                const temps = { ...prev.data.temperatures };
                const wind = { ...prev.data.wind };
                const rain = { ...prev.data.rain };

                const currentTemp = parseFloat(mqttData.outTemp_C);
                const currentGust = parseFloat(mqttData.windGust_kph);
                const currentRainRate = parseFloat(mqttData.rainRate_mm_per_hr);
                const currentDayRain = parseFloat(mqttData.dailyRain_mm || mqttData.rain_mm);

                // DEBUG: Check if diasLluvia exists
                // console.log("MQTT Update - Prev Rain:", prev.data.rain);

                let changed = false;
                const nowTime = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }) + ' ' + new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
                // Simplified time for month view (usually includes day) - keeping simple for now or matching format
                // Month format usually needs day: "DD/MM HH:mm" or just time. 
                // Existing formatWeatherTime in Summary.jsx handles "18/12/2025" or HH:mm. 
                // We will create a string that represents "Today HH:mm". But since `formatWeatherTime` handles standard strings, we can just pass the day.
                // Actually existing logic in Summary.jsx `formatWeatherTime` with `isMonthly=true` expects a date string or day number?
                // Line 21 in Summary.jsx: `cleaned.match(/^(\d{1,2})/);` -> extracts day.
                // So we should format as "DD HH:mm".
                const dayStr = new Date().getDate();
                const timeStr = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
                const newTimeStr = `${dayStr} ${timeStr}`;


                // Update Max Temp
                if (!isNaN(currentTemp) && (temps.max === undefined || currentTemp > temps.max)) {
                    temps.max = currentTemp;
                    temps.maxtime = newTimeStr;
                    changed = true;
                }
                // Update Min Temp
                if (!isNaN(currentTemp) && (temps.min === undefined || currentTemp < temps.min)) {
                    temps.min = currentTemp;
                    temps.mintime = newTimeStr;
                    changed = true;
                }

                // Update Max Gust
                if (!isNaN(currentGust) && (wind.max_gust === undefined || currentGust > wind.max_gust)) {
                    wind.max_gust = currentGust;
                    wind.wmaxtime = newTimeStr;
                    changed = true;
                }

                // Update Max Rain Rate
                if (!isNaN(currentRainRate) && (rain.max_rate === undefined || currentRainRate > rain.max_rate)) {
                    rain.max_rate = currentRainRate;
                    rain.rmaxtime = newTimeStr;
                    changed = true;
                }

                // Update Total Rain (Month)
                // NewMonthTotal = InitialMonthTotal + (LiveDayRain - InitialDayRain)
                if (!isNaN(currentDayRain) && initialToday.data?.rain?.total !== undefined) {
                    const initialDayRain = parseFloat(initialToday.data.rain.total || 0);
                    const initialMonthRain = parseFloat(initialMonth.data.rain.total || 0);

                    if (!isNaN(initialDayRain) && !isNaN(initialMonthRain)) {
                        const delta = currentDayRain - initialDayRain;
                        if (delta > 0) {
                            const newMonthTotal = initialMonthRain + delta;
                            if (Math.abs(newMonthTotal - rain.total) > 0.01) {
                                rain.total = newMonthTotal;

                                // UPDATE RAIN DAYS AND LAST RAIN LIVE
                                // If we just detected new rain for the month, and we didn't have rain today yet (delta > 0)
                                // We trust the backend's initial count. 
                                // To be safe: if currentDayRain > 0 and it was 0 at initial load, increment diasLluvia.
                                if (initialDayRain === 0 && currentDayRain > 0 && !rain._rainDayCounted) {
                                    rain.diasLluvia = (parseInt(rain.diasLluvia) || 0) + 1;
                                    rain._rainDayCounted = true; // prevent multiple increments
                                }

                                // Update Last Rain Date
                                rain.ultimaLluvia = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' +
                                    new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

                                changed = true;
                            }
                        }
                    }
                }

                if (changed) {
                    return {
                        ...prev,
                        data: {
                            ...prev.data,
                            temperatures: temps,
                            wind: wind,
                            rain: rain
                        }
                    };
                }
                return prev;
            });
        }
    }, [mqttData, initialToday, initialMonth]);

    return liveMonth;
};
