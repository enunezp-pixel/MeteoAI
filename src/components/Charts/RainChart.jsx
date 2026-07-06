import React, { useMemo } from 'react';
import Highcharts from '../../initHighcharts';
import HighchartsReact from 'highcharts-react-official';
import { getCommonChartOptions } from '../../utils/highchartsSetup';
import { CHART_COLORS } from '../../utils/chartColors';
import { calculateRainAccumulation } from '../../utils/chartHelpers';
import { useTranslation } from 'react-i18next';

const RainChart = ({ data, period = 'day' }) => {
    const { t } = useTranslation();

    const options = useMemo(() => {
        if (!data || data.length === 0) return null;

        const rainAccumulated = calculateRainAccumulation(data);
        const isHistory = period === 'month' || period === 'year' || period === 'alltime';
        const rateLabel = isHistory ? t('charts.rain.daily') : t('charts.rain.rate');

        // Prepare data series
        const accumulationSeries = data.map((item, index) => [
            new Date(item.timestamp || item.time || item.hour || item.dateTime * 1000).getTime(),
            rainAccumulated[index]
        ]).sort((a, b) => a[0] - b[0]);

        const rateSeries = data.map(item => [
            new Date(item.timestamp || item.time || item.hour || item.dateTime * 1000).getTime(),
            parseFloat(isHistory ? (item.lluvia || item.rain_total || item.rain) : (item.intLluvia ?? item.rainRate ?? item.rainRate_max ?? 0)) || 0
        ]).sort((a, b) => a[0] - b[0]);

        const commonOptions = getCommonChartOptions(t('charts.rain.title'), 'area', data);

        return {
            ...commonOptions,
            yAxis: [{ // Primary yAxis (Accumulation)
                ...commonOptions.yAxis,
                title: {
                    text: `${t('charts.rain.accumulation')} (mm)`,
                    style: { color: CHART_COLORS.rain }
                },
                labels: {
                    format: '{value} mm',
                    style: { color: CHART_COLORS.rain }
                },
                opposite: false
            }, { // Secondary yAxis (Rate)
                title: {
                    text: `${rateLabel} (mm/h)`,
                    style: { color: CHART_COLORS.rainRate }
                },
                labels: {
                    format: '{value} mm/h',
                    style: { color: CHART_COLORS.rainRate }
                },
                gridLineWidth: 0,
                opposite: true
            }],
            series: [{
                name: t('charts.rain.accumulation'),
                type: 'area',
                yAxis: 0,
                data: accumulationSeries,
                color: CHART_COLORS.rain,
                fillColor: CHART_COLORS.secondaryTransparent,
                tooltip: {
                    valueSuffix: ' mm'
                }
            }, {
                name: rateLabel,
                type: 'column',
                yAxis: 1,
                data: rateSeries,
                color: CHART_COLORS.rainRate,
                tooltip: {
                    valueSuffix: ' mm/h'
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

export default RainChart;
