/**
 * Sun Times Calculator
 * Calculates sunrise and sunset times for a given location
 * Based on simplified astronomical algorithms
 */

import { LOCATION_CONFIG } from '../config/location';

// Use coordinates from config
const DEFAULT_LATITUDE = LOCATION_CONFIG.latitude;
const DEFAULT_LONGITUDE = LOCATION_CONFIG.longitude;

/**
 * Calculate Julian Day from a Date object
 */
function getJulianDay(date) {
    const time = date.getTime();
    return (time / 86400000) + 2440587.5;
}

/**
 * Calculate sunrise and sunset times for a given date and location
 * @param {Date} date - The date to calculate for
 * @param {number} latitude - Latitude in degrees
 * @param {number} longitude - Longitude in degrees
 * @returns {Object} Object with sunrise and sunset Date objects
 */
export function getSunTimes(date, latitude = DEFAULT_LATITUDE, longitude = DEFAULT_LONGITUDE) {
    const jd = getJulianDay(date);
    const n = Math.ceil(jd - 2451545.0 + 0.0008);

    const J_star = n - longitude / 360;
    const M = (357.5291 + 0.98560028 * J_star) % 360;
    const M_rad = M * Math.PI / 180;

    const C = 1.9148 * Math.sin(M_rad) + 0.0200 * Math.sin(2 * M_rad) + 0.0003 * Math.sin(3 * M_rad);
    const lambda = (M + C + 180 + 102.9372) % 360;
    const lambda_rad = lambda * Math.PI / 180;

    const J_transit = 2451545.0 + J_star + 0.0053 * Math.sin(M_rad) - 0.0069 * Math.sin(2 * lambda_rad);

    const sin_delta = Math.sin(lambda_rad) * Math.sin(23.44 * Math.PI / 180);
    const cos_delta = Math.sqrt(1 - sin_delta * sin_delta);

    const lat_rad = latitude * Math.PI / 180;
    const cos_omega = (Math.sin(-0.83 * Math.PI / 180) - Math.sin(lat_rad) * sin_delta) / (Math.cos(lat_rad) * cos_delta);

    // Handle polar day/night
    if (cos_omega > 1) {
        // Polar night - sun never rises
        return { sunrise: null, sunset: null, polarNight: true };
    }
    if (cos_omega < -1) {
        // Polar day - sun never sets
        return { sunrise: null, sunset: null, polarDay: true };
    }

    const omega = Math.acos(cos_omega) * 180 / Math.PI;

    const J_rise = J_transit - omega / 360;
    const J_set = J_transit + omega / 360;

    // Convert Julian days to Date objects
    const sunrise = new Date((J_rise - 2440587.5) * 86400000);
    const sunset = new Date((J_set - 2440587.5) * 86400000);

    return { sunrise, sunset };
}

/**
 * Generate night periods for chart plotBands
 * @param {Date} startDate - Start of the time range
 * @param {Date} endDate - End of the time range
 * @param {number} latitude - Latitude in degrees
 * @param {number} longitude - Longitude in degrees
 * @returns {Array} Array of night period objects with 'from' and 'to' timestamps
 */
export function getNightPeriods(startDate, endDate, latitude = DEFAULT_LATITUDE, longitude = DEFAULT_LONGITUDE) {
    const nightPeriods = [];

    // Start from the day before to catch night period that might start before our range
    const currentDate = new Date(startDate);
    currentDate.setDate(currentDate.getDate() - 1);
    currentDate.setHours(0, 0, 0, 0);

    const endTime = endDate.getTime();
    const startTime = startDate.getTime();

    while (currentDate.getTime() < endTime) {
        const { sunrise, sunset, polarNight, polarDay } = getSunTimes(currentDate, latitude, longitude);

        if (polarNight) {
            // Entire day is night
            nightPeriods.push({
                from: Math.max(currentDate.getTime(), startTime),
                to: Math.min(new Date(currentDate.getTime() + 86400000).getTime(), endTime)
            });
        } else if (!polarDay && sunrise && sunset) {
            // Night period from start of day to sunrise
            const dayStart = new Date(currentDate);
            dayStart.setHours(0, 0, 0, 0);

            if (sunrise.getTime() > startTime) {
                nightPeriods.push({
                    from: Math.max(dayStart.getTime(), startTime),
                    to: Math.min(sunrise.getTime(), endTime)
                });
            }

            // Night period from sunset to end of day
            const dayEnd = new Date(currentDate);
            dayEnd.setHours(23, 59, 59, 999);

            if (sunset.getTime() < endTime) {
                nightPeriods.push({
                    from: Math.max(sunset.getTime(), startTime),
                    to: Math.min(dayEnd.getTime(), endTime)
                });
            }
        }

        // Move to next day
        currentDate.setDate(currentDate.getDate() + 1);
    }

    return nightPeriods;
}

/**
 * Get night plot bands for Highcharts
 * @param {Array} data - Chart data array with timestamp or time field
 * @param {number} latitude - Latitude in degrees
 * @param {number} longitude - Longitude in degrees
 * @returns {Array} Array of Highcharts plotBand objects
 */
export function getNightPlotBands(data, latitude = DEFAULT_LATITUDE, longitude = DEFAULT_LONGITUDE) {
    if (!data || data.length === 0) return [];

    // Get time range from data
    const times = data.map(item => {
        const timeValue = item.timestamp || item.time || item.dateTime;
        if (!timeValue) return null;
        return new Date(timeValue).getTime();
    }).filter(t => t !== null);

    if (times.length === 0) return [];

    const startDate = new Date(Math.min(...times));
    const endDate = new Date(Math.max(...times));

    const nightPeriods = getNightPeriods(startDate, endDate, latitude, longitude);

    // Convert to Highcharts plotBands format
    return nightPeriods.map(period => ({
        from: period.from,
        to: period.to,
        color: 'rgba(0, 0, 0, 0.05)', // Subtle gray
        zIndex: 0
    }));
}
