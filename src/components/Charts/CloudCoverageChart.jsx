import React, { useMemo } from 'react';
import Highcharts from '../../initHighcharts';
import HighchartsReact from 'highcharts-react-official';
import { getCommonChartOptions } from '../../utils/highchartsSetup';
import { CHART_COLORS } from '../../utils/chartColors';
import { useTranslation } from 'react-i18next';

const CloudCoverageChart = ({ data, period = 'day' }) => {
    const { t } = useTranslation();

    const options = useMemo(() => {
        if (!data || data.length === 0) return null;

        // Transform data for Highcharts: [timestamp, value]
        const coverageData = data.map(item => {
            const timestamp = new Date(item.timestamp || item.time).getTime();
            const value = parseFloat(item.cobertura);
            return [timestamp, isNaN(value) ? null : value];
        }).sort((a, b) => a[0] - b[0]);

        const commonOptions = getCommonChartOptions('Cobertura Nubosa', 'area', data);

        return {
            ...commonOptions,
            yAxis: {
                ...commonOptions.yAxis,
                title: { text: 'Cobertura (%)' },
                labels: { format: '{value}%' },
                min: 0,
                max: 100
            },
            series: [{
                name: 'Cobertura Nubosa',
                data: coverageData,
                color: CHART_COLORS.info,
                fillColor: {
                    linearGradient: {
                        x1: 0,
                        y1: 0,
                        x2: 0,
                        y2: 1
                    },
                    stops: [
                        [0, 'rgba(100, 149, 237, 0.3)'],
                        [1, 'rgba(255, 255, 255, 0)']
                    ]
                },
                lineWidth: 2,
                threshold: null
            }],
            tooltip: {
                ...commonOptions.tooltip,
                valueDecimals: 1,
                valueSuffix: '%',
                shared: true
            }
        };
    }, [data, period, t]);

    if (!data) return null;

    if (!options) {
        return (
            <div className="flex items-center justify-center p-6 text-gray-500 bg-gray-50 rounded-lg h-96">
                No hay datos de cobertura nubosa disponibles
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

export default CloudCoverageChart;
