// Utility functions for Highcharts configuration
import { getNightPlotBands } from './sunTimes';

/**
 * Get common chart configuration options
 * @param {string} title Chart title
 * @param {string|null} type Series type (line, column, area, etc.)
 * @param {Array} data Optional chart data for night shading
 * @returns {Object} Highcharts options object
 */
export const getCommonChartOptions = (title, type = 'line', data = null) => {
    const baseOptions = {
        chart: {
            type: type,
            animation: {
                duration: 500
            },
            zoomType: 'x',
            panning: true,
            panKey: 'shift',
            backgroundColor: 'transparent'
        },
        title: {
            text: title,
            style: {
                fontSize: '16px',
                fontWeight: '600',
                color: '#374151' // gray-700
            },
            align: 'left'
        },
        xAxis: {
            type: 'datetime',
            gridLineWidth: 1,
            gridLineColor: 'rgba(0,0,0,0.05)',
            lineColor: 'rgba(0,0,0,0.1)',
            tickColor: 'rgba(0,0,0,0.1)',
            dateTimeLabelFormats: {
                hour: '%H:%M',
                day: '%e. %b',
                week: '%e. %b',
                month: '%b \'%y',
                year: '%Y'
            },
            plotBands: data ? getNightPlotBands(data) : []
        },
        yAxis: {
            gridLineColor: 'rgba(0,0,0,0.05)',
            title: {
                style: {
                    color: '#6b7280' // gray-500
                }
            }
        },
        plotOptions: {
            series: {
                marker: {
                    enabled: false,
                    states: {
                        hover: {
                            enabled: true
                        }
                    }
                },
                states: {
                    hover: {
                        brightness: -0.1
                    }
                }
            },
            area: {
                fillOpacity: 0.1,
                lineWidth: 2
            },
            column: {
                borderWidth: 0,
                borderRadius: 2
            }
        },
        tooltip: {
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            borderRadius: 8,
            borderWidth: 0,
            shadow: true,
            useHTML: true,
            headerFormat: '<span style="font-size: 10px">{point.key}</span><br/>',
            style: {
                color: '#333333',
                fontSize: '12px'
            }
        },
        credits: {
            enabled: false
        }
    };

    return baseOptions;
};

/**
 * Helper to get X-axis format based on period
 * @param {string} period 'day', 'week', 'month', 'year'
 */
export const getXAxisDateFormat = (period) => {
    switch (period) {
        case 'day':
            return { format: '{value:%H:%M}' };
        case 'week':
        case 'month':
            return { format: '{value:%e %b}' };
        case 'year':
        case 'all':
            return { format: '{value:%b %Y}' };
        default:
            return undefined;
    }
};

/**
 * Helper to map custom colors to Highcharts
 * @param {string} colorKey Key from CHART_COLORS
 */
export const getChartColor = (colorKey) => {
    return CHART_COLORS[colorKey] || CHART_COLORS.primary;
};

