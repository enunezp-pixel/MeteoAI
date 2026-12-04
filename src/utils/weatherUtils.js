import { CONFIG } from '../config.js';
/**
 * Utility functions for weather data processing (Dates, Icons, etc.)
 */

export const formatDate = (dateString) => {
    try {
        const date = new Date(dateString);
        return `${date.getDate()}/${date.getMonth() + 1}`;
    } catch (e) {
        return "Hoy";
    }
};

export const getDayName = (dateOrIndex) => {
    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

    if (typeof dateOrIndex === 'number') {
        return days[dateOrIndex] || 'Día';
    }

    // If it's a date object
    if (dateOrIndex instanceof Date) {
        return days[dateOrIndex.getDay()];
    }

    return 'Día';
};

/**
 * Maps AEMET weather condition to icon name
 * Supports numeric codes (value field with optional 'n' for night) and text descriptions (descripcion field)
 * Based on official AEMET sky state codes (estadoCielo):
 * 11: Despejado
 * 12: Poco nuboso
 * 13: Intervalos nubosos
 * 14: Nuboso
 * 15: Muy nuboso
 * 16: Cubierto
 * 17: Nubes altas
 * 23: Intervalos nubosos con lluvia
 * 24: Nuboso con lluvia
 * 25: Muy nuboso con lluvia
 * 26: Cubierto con lluvia
 * 33-36: Con nieve
 * 43-45: Intervalos/nuboso/muy nuboso con lluvia escasa
 * 46: Cubierto con lluvia escasa
 * 51-54: Con tormenta
 * 61-64: Con tormenta y lluvia escasa
 * 71-74: Con nieve escasa
 * 81-83: Niebla / Bruma / Calima
 */
export const getConditionIcon = (condition, description = '') => {
    const raw = typeof condition === 'string' ? condition.trim() : (condition !== null && condition !== undefined ? String(condition) : '');
    const isNight = raw.endsWith('n') || (typeof description === 'string' && description.toLowerCase().includes('noche'));
    const cleanDigits = raw.replace(/[^0-9]/g, '');

    // 1. If numeric code is present, map based on official AEMET codes
    if (cleanDigits.length > 0) {
        const code = parseInt(cleanDigits, 10);

        // Despejado (11)
        if (code === 11) return isNight ? 'clear-night' : 'sun';

        // Poco nuboso / Intervalos nubosos / Nubes altas (12, 13, 17)
        if (code === 12 || code === 13 || code === 17) return isNight ? 'partly-cloudy-night' : 'cloud-sun';

        // Nuboso / Muy nuboso / Cubierto (14, 15, 16)
        if (code >= 14 && code <= 16) return 'cloud';

        // Lluvia (23-26): 23 intervalos con lluvia, 24-26 lluvia generalizada/cubierto
        if (code === 23) return 'cloud-rain';
        if (code >= 24 && code <= 26) return 'rain';

        // Nieve (33-36)
        if (code >= 33 && code <= 36) return 'snow';

        // Lluvia escasa (43-46)
        if (code >= 43 && code <= 45) return 'cloud-rain';
        if (code === 46) return 'rain';

        // Tormentas (51-54) y Tormentas con lluvia escasa (61-64)
        if (code >= 51 && code <= 54) return 'storm';
        if (code >= 61 && code <= 64) return 'storm';

        // Nieve escasa (71-74)
        if (code >= 71 && code <= 74) return 'snow';

        // Niebla / Bruma / Calima (81-83)
        if (code >= 81 && code <= 83) return 'fog';
    }

    // 2. If it's a text description (or description argument provided), match with proper priority
    const textToMatch = [description, raw].filter(Boolean).join(' ').toLowerCase();

    if (textToMatch.length > 0) {
        // Tormenta
        if (textToMatch.includes('tormenta') || textToMatch.includes('eléctrica') || textToMatch.includes('electrica') || textToMatch.includes('rayo')) {
            return 'storm';
        }

        // Granizo
        if (textToMatch.includes('granizo')) {
            return 'sleet';
        }

        // Nieve
        if (textToMatch.includes('nieve') || textToMatch.includes('nevada') || textToMatch.includes('nevisca')) {
            return 'snow';
        }

        // Lluvia / Chubascos / Llovizna / Precipitación (must precede general cloudiness!)
        if (textToMatch.includes('lluvia') || textToMatch.includes('chubasco') || textToMatch.includes('llovizna') || textToMatch.includes('precipitación') || textToMatch.includes('precipitacion')) {
            if (textToMatch.includes('escasa') || textToMatch.includes('débil') || textToMatch.includes('debil') || textToMatch.includes('intervalos')) {
                return 'cloud-rain';
            }
            return 'rain';
        }

        // Niebla / Bruma / Calima
        if (textToMatch.includes('bruma') || textToMatch.includes('niebla') || textToMatch.includes('calima')) {
            return 'fog';
        }

        // Despejado / Soleado
        if (textToMatch.includes('despejado') || textToMatch.includes('soleado')) {
            return isNight ? 'clear-night' : 'sun';
        }

        // Poco nuboso / Intervalos nubosos / Nubes altas
        if (textToMatch.includes('poco nuboso') || textToMatch.includes('intervalos nubosos') || textToMatch.includes('nubes altas') || textToMatch.includes('claros')) {
            return isNight ? 'partly-cloudy-night' : 'cloud-sun';
        }

        // Nuboso / Cubierto
        if (textToMatch.includes('nuboso') || textToMatch.includes('cubierto') || textToMatch.includes('nublado')) {
            return 'cloud';
        }

        // Viento
        if (textToMatch.includes('viento')) {
            return 'wind';
        }
    }

    // Default fallback
    return 'cloud';
};

export const getIconClass = (iconName) => {
    const iconMap = {
        'sun': 'wi wi-day-sunny',
        'cloud-sun': 'wi wi-day-cloudy',
        'cloud': 'wi wi-cloudy',
        'cloud-rain': 'wi wi-rain',
        'rain': 'wi wi-rain',
        'snow': 'wi wi-snow',
        'storm': 'wi wi-thunderstorm',
        'fog': 'wi wi-fog',
        'clear-night': 'wi wi-night-clear',
        'partly-cloudy-night': 'wi wi-night-alt-cloudy',
        'sleet': 'wi wi-sleet',
        'wind': 'wi wi-strong-wind'
    };
    return iconMap[iconName] || 'wi wi-day-sunny';
};

/**
 * Process historical data for monthly view
 * Calculates summary statistics and formats daily rows
 */
export const processHistoryData = (data, month) => {
    console.log('[processHistoryData] Received data length:', data?.length);

    if (!data || data.length === 0) {
        return { processed: [], calculatedSummary: null };
    }

    const processed = data.map(item => {
        // Adjust column names based on API response (both Spanish and legacy WeeWX)
        const dateObj = new Date(item.dateTime * 1000);
        return {
            date: dateObj.toLocaleDateString('es-ES', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            }),
            dateTime: item.dateTime,
            tempMax: item.tempExt_max ?? item.outTemp_max ?? -Infinity,
            tempMin: item.tempExt_min ?? item.outTemp_min ?? Infinity,
            tempAvg: item.tempExt ?? ((item.outTemp_max !== undefined && item.outTemp_min !== undefined) ? ((item.outTemp_max + item.outTemp_min) / 2) : 0),
            rainTotal: item.lluvia ?? item.rain ?? 0,
            windMax: item.Rafaga_max ?? item.windGust_max ?? 0,
            windSpeed: item.velViento ?? item.windSpeed ?? 0,
            windDir: item.dirViento ?? item.windDir ?? 0,
            humidityMax: item.Humedad_max ?? item.outHumidity_max ?? null,
            humidityMin: item.Humedad_min ?? item.outHumidity_min ?? null,
            barometerAvg: item.barometro ?? (item.barometro_max !== undefined && item.barometro_min !== undefined ? (item.barometro_max + item.barometro_min) / 2 : (item.barometer_max !== undefined && item.barometer_min !== undefined ? (item.barometer_max + item.barometer_min) / 2 : null)),
            radiationMax: item.radiacion_max ?? item.radiation_max ?? 0,
            sunHours: item.horasSol ?? 0
        };
    });

    // Calculate Summary
    const summary = {
        temperatures: {
            max: -Infinity,
            min: Infinity,
            avg: 0,
            mean_max: 0,
            mean_min: 0
        },
        wind: {
            max_gust: 0
        },
        rain: {
            total: 0,
            maxRate: 0,
            days: 0
        },
        radiation: {
            max: 0,
            hours: 0
        }
    };

    let tempSum = 0;
    let tempMaxSum = 0;
    let tempMinSum = 0;
    let count = 0;

    processed.forEach(day => {
        if (day.tempMax > summary.temperatures.max) summary.temperatures.max = day.tempMax;
        if (day.tempMin < summary.temperatures.min) summary.temperatures.min = day.tempMin;

        // Avg approx
        const dayAvg = (day.tempMax + day.tempMin) / 2;
        tempSum += dayAvg;

        if (day.tempMax !== -Infinity) tempMaxSum += day.tempMax;
        if (day.tempMin !== Infinity) tempMinSum += day.tempMin;

        if (day.windMax > summary.wind.max_gust) summary.wind.max_gust = day.windMax;

        summary.rain.total += day.rainTotal;
        if (day.rainTotal > 0) summary.rain.days++;
        // maxRate might not be in daily summary unless we have it. Assuming 0 for now if not available.

        if (day.radiationMax > summary.radiation.max) summary.radiation.max = day.radiationMax;
        summary.radiation.hours += (day.sunHours || 0);

        count++;
    });

    if (count > 0) {
        summary.temperatures.avg = tempSum / count;
        summary.temperatures.mean_max = tempMaxSum / count;
        summary.temperatures.mean_min = tempMinSum / count;
    } else {
        summary.temperatures.max = null;
        summary.temperatures.min = null;
    }

    console.log('[processHistoryData] Processed length:', processed.length);
    console.log('[processHistoryData] First 3 dates:', processed.slice(0, 3).map(d => d.date));
    console.log('[processHistoryData] Last 3 dates:', processed.slice(-3).map(d => d.date));

    return { processed, calculatedSummary: summary };
};


export const getWindRotation = (dir) => {
    switch (dir) {
        case 'N': return 0;
        case 'NNE': return 22.5;
        case 'NE': return 45;
        case 'ENE': return 67.5;
        case 'E': return 90;
        case 'ESE': return 112.5;
        case 'SE': return 135;
        case 'SSE': return 157.5;
        case 'S': return 180;
        case 'SSW': return 202.5;
        case 'SW': return 225;
        case 'WSW': return 247.5;
        case 'W': return 270;
        case 'WNW': return 292.5;
        case 'NW': return 315;
        case 'NNW': return 337.5;
        default: return 0;
    }
};

export const guessCondition = (d) => {
    // Priority 1: Active Rain
    const rainRate = Number(d?.rainRate || 0);
    if (rainRate > CONFIG.thresholds.rain.active) return 'rain';

    // Priority 2: Recent Rain
    const rain = Number(d?.rain || 0);
    if (rain > CONFIG.thresholds.rain.recent) return 'rain';

    // Priority 3: Cloudiness based on Radiation
    const radiation = Number(d?.radiation || 0);
    if (radiation < CONFIG.thresholds.radiation.low) return 'cloudy';
    if (radiation < CONFIG.thresholds.radiation.high) return 'cloudy';

    return 'clear';
};

export const getDailyTemp = (todayData, key) => {
    if (!todayData) return undefined;

    let val = undefined;
    // 1. Direct structure (current API) - e.g. tempExt_max, outTemp_max
    if (key === 'max') val = todayData.tempExt_max ?? todayData.outTemp_max;
    else if (key === 'min') val = todayData.tempExt_min ?? todayData.outTemp_min;

    // 2. Compatibility with nested temperatures object
    if (val === undefined) {
        if (todayData?.temperatures?.[key] !== undefined) {
            val = todayData.temperatures[key];
        }
        else if (todayData?.data?.temperatures?.[key] !== undefined) {
            val = todayData.data.temperatures[key];
        }
    }

    // 3. Flat structure fallback (temp_max, temp_min)
    if (val === undefined) {
        val = todayData?.[`temp_${key}`];
    }

    // Format if valid number
    const num = parseFloat(val);
    return !isNaN(num) ? num.toFixed(1) : undefined;
};

export const getDailyTime = (todayData, key) => {
    if (!todayData) return '--:--';

    // 1. Direct check (current API)
    // 2. Check direct and nested structure
    const rawValue = todayData?.[key] || todayData?.temperatures?.[key] || todayData?.data?.temperatures?.[key];

    let cleanTime = rawValue;
    if (cleanTime && typeof cleanTime !== 'string') cleanTime = String(cleanTime);
    if (typeof cleanTime === 'string') {
        const cleaned = cleanTime.replace(/[(),]/g, '').trim();
        // Extract only the time part (HH:mm or HH:mm:ss)
        const timeMatch = cleaned.match(/(\d{1,2}:\d{2}(?::\d{2})?)/);
        return timeMatch ? timeMatch[1] : (cleaned || '--:--');
    }
    return '--:--';
};
