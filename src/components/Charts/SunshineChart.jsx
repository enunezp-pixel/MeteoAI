import React, { useMemo } from 'react';
import Highcharts from '../../initHighcharts';
import HighchartsReact from 'highcharts-react-official';
import { getCommonChartOptions } from '../../utils/highchartsSetup';
import { CHART_COLORS } from '../../utils/chartColors';
import { useTranslation } from 'react-i18next';

const SunshineChart = ({ data, period = 'day' }) => {
    const { t } = useTranslation();

    const options = useMemo(() => {
        if (!data || data.length === 0) return null;

        // Data Series - plot actual sunshine hours
        const sunshineSeries = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.horasSol) || 0
        ]).sort((a, b) => a[0] - b[0]);

        // Also show radiation for context
        const radSeries = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.radiacion || item.radiation_Wpm2) || 0
        ]).sort((a, b) => a[0] - b[0]);

        const commonOptions = getCommonChartOptions(t('charts.sunshine.title'), 'column', data);

        return {
            ...commonOptions,
            yAxis: [{ // Primary Axis: Sunshine
                ...commonOptions.yAxis,
                title: {
                    text: t('charts.sunshine.sunshineHours'),
                    style: { color: CHART_COLORS.sunshine }
                },
                labels: {
                    format: '{value} h',
                    style: { color: CHART_COLORS.sunshine }
                },
                min: 0
            }, { // Secondary Axis: Radiation
                title: {
                    text: `${t('charts.solar.radiation')} (W/m²)`,
                    style: { color: CHART_COLORS.radiation }
                },
                opposite: true,
                min: 0,
                gridLineWidth: 0,
                labels: {
                    format: '{value} W/m²',
                    style: { color: CHART_COLORS.radiation }
                }
            }],
            series: [{
                name: t('charts.sunshine.sunshine'),
                type: 'area', // Changed to area to match TempChart
                yAxis: 0,
                data: sunshineSeries,
                color: CHART_COLORS.sunshine,
                fillColor: {
                    linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
                    stops: [
                        [0, Highcharts.color(CHART_COLORS.sunshine).setOpacity(0.6).get('rgba')],
                        [1, Highcharts.color(CHART_COLORS.sunshine).setOpacity(0.0).get('rgba')]
                    ]
                },
                lineWidth: 2,
                marker: { enabled: false },
                tooltip: {
                    valueSuffix: ' h'
                }
            }, {
                name: t('charts.solar.radiation'),
                type: 'line',
                yAxis: 1,
                data: radSeries,
                color: CHART_COLORS.radiation,
                lineWidth: 1,
                opacity: 0.5,
                marker: { enabled: false },
                dashStyle: 'Dot'
            }]
        };
    }, [data, period, t]);

    if (!data) return null;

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

export default SunshineChart;
