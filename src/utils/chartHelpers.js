// Helper function to get time configuration for charts based on the active period
import { es } from 'date-fns/locale';

export const getTimeConfig = (period) => {
    switch (period) {
        case 'day':
            return {
                unit: 'hour',
                stepSize: 2,
                displayFormats: { hour: 'HH:mm' },
                tooltipFormat: 'HH:mm',
                xAxisTitle: 'Hora',
                adapters: {
                    date: {
                        locale: es
                    }
                }
            };
        case 'week':
            return {
                unit: 'day',
                stepSize: 1,
                displayFormats: { day: 'dd/MM' },
                tooltipFormat: 'dd/MM/yyyy HH:mm',
                xAxisTitle: 'Fecha',
                adapters: {
                    date: {
                        locale: es
                    }
                }
            };
        case 'month':
            return {
                unit: 'day',
                stepSize: 3,
                displayFormats: { day: 'dd/MM' },
                tooltipFormat: 'dd/MM/yyyy HH:mm',
                xAxisTitle: 'Fecha',
                adapters: {
                    date: {
                        locale: es
                    }
                }
            };
        case 'year':
            return {
                unit: 'month',
                stepSize: 1,
                displayFormats: { year: 'yyyy' },
                tooltipFormat: 'dd/MM/yyyy',
                xAxisTitle: 'Mes',
                adapters: {
                    date: {
                        locale: es
                    }
                }
            };
        case 'all':
            return {
                unit: 'month',
                stepSize: 3,
                displayFormats: { month: 'MMM yyyy' },
                tooltipFormat: 'dd/MM/yyyy',
                xAxisTitle: 'Mes/Año',
                adapters: {
                    date: {
                        locale: es
                    }
                }
            };
        default:
            return {
                unit: 'hour',
                stepSize: 1,
                displayFormats: { hour: 'HH:mm' },
                tooltipFormat: 'HH:mm',
                xAxisTitle: 'Hora',
                adapters: {
                    date: {
                        locale: es
                    }
                }
            };
    }
};

/**
 * Configuración común de plugins para todos los charts
 * @param {string} title - Título del chart
 * @param {Object} customCallbacks - Callbacks personalizados para tooltip
 * @returns {Object} - Configuración de plugins
 */
export const getCommonPluginConfig = (title, customCallbacks = {}) => ({
    title: {
        display: true,
        text: title,
        font: { size: 14 }
    },
    tooltip: {
        mode: 'index',
        intersect: false,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        padding: 10,
        cornerRadius: 6,
        callbacks: customCallbacks
    },
    legend: {
        labels: {
            usePointStyle: true,
            pointStyle: 'line'
        }
    }
});

/**
 * Configuración común de escalas X (tiempo) para charts
 * @param {string} period - Período activo ('day', 'week', 'month', 'year', 'all')
 * @returns {Object} - Configuración del eje X
 */
export const getCommonXScale = (period) => {
    const timeConfig = getTimeConfig(period);
    return {
        title: { display: true, text: timeConfig.xAxisTitle },
        type: 'time',
        time: {
            unit: timeConfig.unit,
            stepSize: timeConfig.stepSize,
            displayFormats: timeConfig.displayFormats,
            tooltipFormat: timeConfig.tooltipFormat,
        },
        adapters: timeConfig.adapters,
        ticks: { maxRotation: 45 }
    };
};

/**
 * Configuración común de escala Y para charts
 * @param {Object} config - Configuración personalizada del eje Y
 * @returns {Object} - Configuración del eje Y
 */
export const getCommonYScale = (config = {}) => ({
    title: {
        display: true,
        text: config.label || '',
        font: { size: 12, weight: 'bold' }
    },
    beginAtZero: config.beginAtZero !== undefined ? config.beginAtZero : false,
    grid: {
        color: config.gridColor || 'rgba(0, 0, 0, 0.05)'
    },
    ticks: {
        font: { size: 10 },
        precision: config.precision !== undefined ? config.precision : 0,
        callback: config.tickCallback || function (value) {
            return value.toFixed(config.decimals || 0);
        }
    },
    position: config.position,
    ...config.extra
});

/**
 * Convierte grados a puntos cardinales (N, E, S, O)
 * @param {number} degrees - Grados (0-360)
 * @returns {string} - Punto cardinal
 */
export const degreesTo4Cardinal = (degrees) => {
    const normalized = ((degrees % 360) + 360) % 360;

    if (normalized >= 315 || normalized < 45) return 'N';
    if (normalized >= 45 && normalized < 135) return 'E';
    if (normalized >= 135 && normalized < 225) return 'S';
    if (normalized >= 225 && normalized < 315) return 'O';

    return 'N';
};

/**
 * Calcula la acumulación de lluvia a partir de datos
 * @param {Array} data - Array de datos con propiedad 'rain'
 * @returns {Array} - Array con valores acumulados
 */
export const calculateRainAccumulation = (data) => {
    let accumulated = 0;
    return data.map(item => {
        // Support raw 'rain', aggregated 'rain_total', or 'dailyRain'
        const currentRain = parseFloat(item.rain || item.rain_total || item.dailyRain) || 0;
        accumulated += currentRain;
        return accumulated;
    });
};

/**
 * Calcula la acumulación de un valor a partir de datos
 * @param {Array} data - Array de datos
 * @param {string} key - Clave del valor a acumular (ej: 'rain', 'ET')
 * @returns {Array} - Array con valores acumulados
 */
export const calculateAccumulation = (data, key) => {
    let accumulated = 0;
    return data.map(item => {
        // Try exact key first, then lowercase, then 'value' as fallback or just 0
        const val = parseFloat(item[key] || item[key.toLowerCase()]) || 0;
        accumulated += val;
        return accumulated;
    });
};

