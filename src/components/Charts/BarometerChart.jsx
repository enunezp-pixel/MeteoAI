import React, { useMemo } from 'react';
import Highcharts from '../../initHighcharts';
import HighchartsReact from 'highcharts-react-official';
import { getCommonChartOptions } from '../../utils/highchartsSetup';
import { CHART_COLORS } from '../../utils/chartColors';
import { useTranslation } from 'react-i18next';

const BarometerChart = ({ data, period = 'day' }) => {
    const { t } = useTranslation();

    const options = useMemo(() => {
        if (!data || data.length === 0) return null;

        const seriesData = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.barometro || item.barometer || item.pressure) || null
        ]).sort((a, b) => a[0] - b[0]);

        const commonOptions = getCommonChartOptions(t('charts.pressure.title'), 'line', data);

        return {
            ...commonOptions,
            title: { ...commonOptions.title, text: t('charts.pressure.title') },
            yAxis: {
                ...commonOptions.yAxis,
                title: { text: `${t('charts.pressure.axisLabel')} (mbar)` },
                labels: { format: '{value} mbar' }
            },
            series: [{
                name: t('charts.pressure.title'),
                data: seriesData,
                color: CHART_COLORS.primary,
                fillColor: CHART_COLORS.primaryTransparent,
                lineWidth: 2,
                type: 'area', // Look nice as area
                threshold: null
            }],
            tooltip: {
                ...commonOptions.tooltip,
                valueSuffix: ' mbar',
                valueDecimals: 1
            }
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

export default BarometerChart;
