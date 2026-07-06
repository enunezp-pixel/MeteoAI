import { useMemo } from 'react';
import Highcharts from '../../initHighcharts';
import HighchartsReact from 'highcharts-react-official';
import highchartsTheme from './HighchartsTheme';
import { useTranslation } from 'react-i18next';

// Modules (HighchartsMore, Windbarb) are initialized globally in src/initHighcharts.js

const HistoryChart = ({ title, data, type = 'combined', height = 400 }) => {
    const { t } = useTranslation();

    // No local init needed

    console.log('HistoryChart Render:', { title, dataLength: data?.length, type });

    const options = useMemo(() => {
        if (!data || data.length === 0) return {};

        // Prepare timestamps (assuming data has 'dateTime' or 'timestamp' in seconds)
        // Highcharts expects milliseconds
        const processedData = data.map(d => {
            const ts = (d.dateTime || d.timestamp) * 1000;
            return { ...d, ts };
        }).sort((a, b) => a.ts - b.ts);

        // const categories = processedData.map(d => d.ts); // We'll use datetime axis typically, but for simplicity

        const commonOptions = {
            chart: {
                height: height,
                zoomType: 'x',
                panning: true,
                panKey: 'shift'
            },
            title: {
                text: title
            },
            xAxis: {
                type: 'datetime',
                ordinal: false, // Use linear time axis
                crosshair: true,
                dateTimeLabelFormats: {
                    day: '%e. %b',
                    hour: '%H:%M'
                }
            },
            plotOptions: {
                series: {
                    dataGrouping: {
                        enabled: false // Disable grouping to show exact daily points
                    },
                    borderWidth: 0,
                    marker: {
                        enabled: false,
                        states: {
                            hover: {
                                enabled: true
                            }
                        }
                    }
                },
                column: {
                    borderWidth: 0,
                    borderRadius: 2
                },
                area: {
                    fillOpacity: 0.3
                }
            },
            time: {
                useUTC: true
            }
        };

        if (type === 'combined') {
            return {
                ...commonOptions,
                yAxis: [{ // Primary yAxis (Temp)
                    labels: {
                        format: '{value}°C',
                        style: { color: highchartsTheme.colors[0] }
                    },
                    title: {
                        text: t('charts.temp.title'),
                        style: { color: highchartsTheme.colors[0] }
                    },
                    height: '100%'
                }, { // Secondary yAxis (Rain)
                    title: {
                        text: t('charts.rain.title'),
                        style: { color: highchartsTheme.colors[1] }
                    },
                    labels: {
                        format: '{value} mm',
                        style: { color: highchartsTheme.colors[1] }
                    },
                    opposite: true,
                    min: 0
                }],
                tooltip: {
                    shared: true,
                    xDateFormat: '%Y-%m-%d %H:%M'
                },
                series: [{
                    name: t('charts.temp.title'),
                    type: 'spline',
                    yAxis: 0,
                    data: processedData.map(d => [d.ts, d.tempAvg || d.outTemp]),
                    tooltip: { valueSuffix: ' °C' },
                    color: highchartsTheme.colors[0],
                    zIndex: 2
                }, {
                    name: t('charts.rain.title'),
                    type: 'column',
                    yAxis: 1,
                    data: processedData.map(d => [d.ts, d.rain || 0]),
                    tooltip: { valueSuffix: ' mm' },
                    color: highchartsTheme.colors[1],
                    zIndex: 1,
                    pointPadding: 0,
                    groupPadding: 0,
                    borderWidth: 0
                }]
            };
        }

        if (type === 'wind') {
            return {
                ...commonOptions,
                yAxis: [{
                    title: { text: t('charts.wind.speed') },
                    labels: { format: '{value} km/h' },
                    min: 0,
                    height: '100%'
                }, {
                    title: { text: t('charts.wind.direction') },
                    labels: { format: '{value}°' },
                    min: 0,
                    max: 360,
                    tickInterval: 90,
                    opposite: true,
                    height: '100%',
                    gridLineWidth: 0
                }],
                tooltip: {
                    shared: true,
                    xDateFormat: '%Y-%m-%d %H:%M'
                },
                series: [{
                    name: t('charts.wind.gust'),
                    type: 'spline',
                    yAxis: 0,
                    data: processedData.map(d => [d.ts, d.windGust]),
                    color: highchartsTheme.colors[3], // Reddish for gusts
                    tooltip: { valueSuffix: ' km/h' },
                    dashStyle: 'ShortDot'
                }, {
                    name: t('charts.wind.speed'),
                    type: 'area',
                    yAxis: 0,
                    data: processedData.map(d => [d.ts, d.windSpeed]),
                    color: highchartsTheme.colors[2],
                    tooltip: { valueSuffix: ' km/h' }
                }, {
                    name: t('charts.wind.direction'),
                    type: 'scatter',
                    yAxis: 1,
                    data: processedData.map(d => [d.ts, d.windDir]),
                    color: 'rgba(54, 162, 235, 0.5)',
                    marker: {
                        enabled: true,
                        radius: 3,
                        symbol: 'circle'
                    },
                    tooltip: {
                        valueSuffix: '°'
                    }
                }]
            };
        }

        if (type === 'sun') {
            return {
                ...commonOptions,
                yAxis: [{
                    title: { text: t('charts.solar.radiation') + ' (W/m²)' },
                    labels: { format: '{value} W/m²' },
                    min: 0,
                    height: '100%'
                }, {
                    title: { text: t('charts.sunshine.sunshineHours') },
                    labels: { format: '{value} h' },
                    opposite: true,
                    min: 0,
                    height: '100%'
                }],
                tooltip: {
                    shared: true,
                    xDateFormat: '%Y-%m-%d'
                },
                series: [{
                    name: t('charts.solar.radiation'),
                    type: 'area',
                    yAxis: 0,
                    data: processedData.map(d => [d.ts, d.radiation_max || 0]),
                    color: '#eab308', // yellow-500
                    fillOpacity: 0.2,
                    tooltip: { valueSuffix: ' W/m²' }
                }, {
                    name: t('charts.sunshine.sunshineHours'),
                    type: 'column',
                    yAxis: 1,
                    data: processedData.map(d => [d.ts, d.sun_hours || 0]),
                    color: '#f59e0b', // amber-500
                    tooltip: { valueSuffix: ' h' }
                }]
            };
        }

        // Default: Generic Line
        return {
            ...commonOptions,
            series: [{
                name: title,
                data: processedData.map(d => [d.ts, d.value]),
                type: 'spline'
            }]
        };

    }, [data, title, type, t, height]);

    if (!data) return <div className="h-64 flex items-center justify-center text-gray-500">{t('charts.noData')}</div>;

    return (
        <div className="w-full bg-slate-900/50 rounded-xl p-4 border border-slate-800">
            <HighchartsReact
                highcharts={Highcharts}
                options={options}
            />
        </div>
    );
};

export default HistoryChart;
