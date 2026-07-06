import React, { useMemo } from 'react';
import Highcharts from '../../initHighcharts';
import HighchartsReact from 'highcharts-react-official';
import { getCommonChartOptions } from '../../utils/highchartsSetup';
import { CHART_COLORS } from '../../utils/chartColors';
import { degreesTo4Cardinal } from '../../utils/chartHelpers';
import { useTranslation } from 'react-i18next';

const WindChart = ({ data, period = 'day' }) => {
    const { t } = useTranslation();

    const options = useMemo(() => {
        if (!data || data.length === 0) return null;

        // Prepare Series Data [timestamp, value]
        const speedSeries = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.velViento || item.windSpeed) || 0
        ]).sort((a, b) => a[0] - b[0]);

        const gustSeries = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.Rafaga || item.windGust) || 0
        ]).sort((a, b) => a[0] - b[0]);

        const dirSeries = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.windDir) || 0
        ]).sort((a, b) => a[0] - b[0]);

        const commonOptions = getCommonChartOptions(t('charts.wind.title'), 'line', data);

        return {
            ...commonOptions,
            yAxis: [{ // Primary Axis: Speed
                ...commonOptions.yAxis,
                title: {
                    text: `${t('charts.wind.speed')} (Km/h)`,
                    style: { color: CHART_COLORS.wind }
                },
                labels: {
                    format: '{value} Km/h',
                    style: { color: CHART_COLORS.wind }
                },
                min: 0
            }, { // Secondary Axis: Direction
                title: {
                    text: t('charts.wind.direction'),
                    style: { color: CHART_COLORS.windDir }
                },
                opposite: true,
                min: 0,
                max: 360,
                tickInterval: 90,
                gridLineWidth: 0,
                labels: {
                    formatter: function () {
                        return degreesTo4Cardinal(this.value);
                    },
                    style: { color: CHART_COLORS.windDir }
                }
            }],
            series: [{
                name: t('charts.wind.title'),
                type: 'line',
                yAxis: 0,
                data: speedSeries,
                color: CHART_COLORS.wind,
                lineWidth: 3,
                marker: { enabled: false }
            }, {
                name: t('charts.wind.gust'),
                type: 'line',
                yAxis: 0,
                data: gustSeries,
                color: CHART_COLORS.windGust,
                lineWidth: 2,
                dashStyle: 'ShortDash',
                marker: { enabled: false }
            }, {
                name: t('charts.wind.direction'),
                type: 'scatter',
                yAxis: 1,
                data: dirSeries,
                color: CHART_COLORS.windDir,
                marker: {
                    enabled: true,
                    radius: 2,
                    symbol: 'circle'
                },
                tooltip: {
                    pointFormatter: function () {
                        return `<span style="color:${this.color}">\u25CF</span> ${this.series.name}: <b>${this.y}° (${degreesTo4Cardinal(this.y)})</b><br/>`;
                    }
                }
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

export default WindChart;
