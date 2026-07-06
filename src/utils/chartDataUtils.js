export const normalizeData = (rawData) => {
    if (!rawData) return [];
    const data = Array.isArray(rawData) ? rawData : (rawData.data || []);

    return data.map(item => {
        // 1. Common Timestamp mapping
        let ts = item.dateTime || item.timestamp || item.time || item.hour;
        if (typeof ts === 'string' && !isNaN(ts) && ts.length === 10) {
            ts = parseInt(ts, 10);
        }
        if (typeof ts === 'number' && ts < 10000000000) {
            ts = ts * 1000;
        } else if (typeof ts === 'string') {
            const parsed = new Date(ts).getTime();
            if (!isNaN(parsed)) ts = parsed;
        }

        // 2. Helper to find values in variants
        const getVal = (...args) => {
            for (const val of args) {
                if (val !== undefined && val !== null) return val;
            }
            return null;
        };

        const rain = getVal(item.lluvia, item.rain, item.rain_mm, item.rain_total, item.totalRain, 0);
        const rainRate = getVal(item.intLluvia, item.rainRate, item.rainrate, item.rainRate_max, item.rainRate_mm_per_hour, 0);
        const outTemp = getVal(item.tempExt, item.outTemp, item.temp, item.temp_avg, 0);

        return {
            ...item,
            timestamp: ts,
            time: ts,
            outTemp: outTemp,
            maxTemp: item.tempExt_max ?? (item.temp_max !== undefined ? item.temp_max : (item.maxTemp || outTemp)),
            minTemp: item.tempExt_min ?? (item.temp_min !== undefined ? item.temp_min : (item.minTemp || outTemp)),
            inTemp: getVal(item.tempInt, item.inTemp, item.inTemp_C, item.intemp_avg, item.inTemp_avg, 0),
            humidity: getVal(item.Humedad, item.outHumidity, item.humidity, item.humidity_avg, 0),
            pressure: getVal(item.barometro, item.barometer, item.pressure, item.pressure_avg, 0),
            windSpeed: getVal(item.velViento, item.windSpeed, item.wind_avg, 0),
            windGust: getVal(item.Rafaga, item.windGust, item.wind_max, 0),
            rain: rain,
            rainRate: rainRate,
            radiation: getVal(item.radiacion, item.radiation, item.solar_rad, 0),
            uv: getVal(item.UV, item.uv, 0),
            horasSol: getVal(item.horasSol, item.sunshine, item.sunshineHours, 0)
        };
    }).filter(item => !isNaN(item.timestamp));
};
