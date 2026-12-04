import React, { useMemo } from 'react';
import Highcharts from '../../initHighcharts';
import HighchartsReact from 'highcharts-react-official';
import { getCommonChartOptions } from '../../utils/highchartsSetup';
import { CHART_COLORS } from '../../utils/chartColors';
import { useTranslation } from 'react-i18next';

const TempChart = ({ data, period = 'day' }) => {
    const { t } = useTranslation();

    // Memoize the chart options to prevent unnecessary re-renders
    const options = useMemo(() => {
        if (!data || data.length === 0) return null;

        // Calculate average for the reference line
        const validTemps = data
            .map(item => parseFloat(item.tempExt || item.outTemp))
            .filter(val => !isNaN(val));
			
		// For the "year" period, each data point already represents one full day
        // (daily aggregates), so we can show max/min/avg as 3 separate lines
        // instead of a single average line.
        const isYearView = period === 'year';


        const media = validTemps.length > 0
            ? validTemps.reduce((sum, val) => sum + val, 0) / validTemps.length
            : null;
		if (isYearView) {
            const sorted = [...data].sort((a, b) =>
                new Date(a.timestamp || a.time).getTime() - new Date(b.timestamp || b.time).getTime()
            );

            const toSeries = (getter) => sorted.map(item => {
                const timestamp = new Date(item.timestamp || item.time).getTime();
                const value = parseFloat(getter(item));
                return [timestamp, isNaN(value) ? null : value];
            });

            const maxData = toSeries(item => item.maxTemp ?? item.tempExt_max ?? item.temp_max);
            const minData = toSeries(item => item.minTemp ?? item.tempExt_min ?? item.temp_min);
            const avgData = toSeries(item => item.tempExt ?? item.outTemp ?? item.temp_avg);

            const commonOptions = getCommonChartOptions(t('charts.temp.title'), 'line', data);

            return {
                ...commonOptions,
                series: [
                    {
                        name: t('charts.temp.max'),
                        data: maxData,
                        color: CHART_COLORS.tempMax,
                        lineWidth: 2,
                        threshold: null
                    },
                    {
                        name: t('charts.temp.min'),
                        data: minData,
                        color: CHART_COLORS.tempMin,
                        lineWidth: 2,
                        threshold: null
                    },
                    {
                        name: t('charts.temp.mean'),
                        data: avgData,
                        color: CHART_COLORS.sunshine,
                        lineWidth: 2,
                        threshold: null
                    }
                ],
                yAxis: {
                    ...commonOptions.yAxis,
                    title: { text: `${t('charts.temp.axisLabel')} (°C)` },
                    labels: {
                        format: '{value:.1f}°C'
                    }
                },
                tooltip: {
                    ...commonOptions.tooltip,
                    shared: true,
                    valueDecimals: 1,
                    valueSuffix: '°C'
                }
            };
        }

        // Transform data for Highcharts: [timestamp, value]
        // Note: Highcharts expects timestamps in milliseconds
        const seriesData = data.map(item => {
            const timestamp = new Date(item.timestamp || item.time).getTime();
            const value = parseFloat(item.tempExt || item.outTemp);
            return [timestamp, isNaN(value) ? null : value];
        }).sort((a, b) => a[0] - b[0]); // Ensure sorted by time

        const commonOptions = getCommonChartOptions(t('charts.temp.title'), 'area', data);

        return {
            ...commonOptions,
            series: [{
                name: t('charts.temp.title'),
                data: seriesData,
                color: CHART_COLORS.primary,
                fillColor: {
                    linearGradient: {
                        x1: 0,
                        y1: 0,
                        x2: 0,
                        y2: 1
                    },
                    stops: [
                        [0, CHART_COLORS.primaryTransparent],
                        [1, 'rgba(255,255,255,0)']
                    ]
                },
                lineWidth: 2,
                threshold: null
            }],
            yAxis: {
                ...commonOptions.yAxis,
                title: { text: `${t('charts.temp.axisLabel')} (°C)` },
                labels: {
                    format: '{value:.1f}°C'
                },
                plotLines: media !== null ? [{
                    value: media,
                    color: CHART_COLORS.average,
                    dashStyle: 'Dash',
                    width: 2,
                    label: {
                        text: `${t('charts.temp.mean')}: ${media.toFixed(1)}°C`,
                        align: 'right',
                        style: {
                            color: CHART_COLORS.average,
                            fontWeight: 'bold'
                        }
                    },
                    zIndex: 5
                }] : []
            },
            tooltip: {
                ...commonOptions.tooltip,
                valueDecimals: 1,
                valueSuffix: '°C'
            }
        };
    }, [data, period, t]);

    if (!data) {
        return (
            <div className="flex items-center justify-center p-6 text-gray-500 bg-gray-50 rounded-lg h-96">
                {t('charts.temp.loading')}
            </div>
        );
    }

    if (!options) {
        return (
            <div className="flex items-center justify-center p-6 text-gray-500 bg-gray-50 rounded-lg h-96">
                {t('charts.noData')}
            </div>
        );
    }

    return (
        <div className="h-96 w-full">
            <HighchartsReact
                highcharts={Highcharts}
                options={options}
                containerProps={{ style: { height: '100%', width: '100%' } }}
            />
        </div>
    );
};

export default TempChart;
