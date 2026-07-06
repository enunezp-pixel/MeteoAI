import React, { useMemo } from 'react';
import Highcharts from '../../initHighcharts';
import HighchartsReact from 'highcharts-react-official';
import { getCommonChartOptions } from '../../utils/highchartsSetup';
import { CHART_COLORS } from '../../utils/chartColors';

const IndoorOutdoorTempChart = ({ data, period = 'day' }) => {
    const options = useMemo(() => {
        if (!data || data.length === 0) return null;

        const inTempSeries = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.tempInt) || null
        ]).sort((a, b) => a[0] - b[0]);

        const extraTempSeries = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.extraTemp1) || null
        ]).sort((a, b) => a[0] - b[0]);

        const commonOptions = getCommonChartOptions('Temperatura Interior vs Exterior', 'line', data);

        return {
            ...commonOptions,
            yAxis: {
                ...commonOptions.yAxis,
                title: { text: 'Temperatura (°C)' },
                labels: { format: '{value:.1f}°C' }
            },
            series: [{
                name: 'Interior',
                data: inTempSeries,
                color: CHART_COLORS.warning,
                lineWidth: 2,
                marker: { enabled: false }
            }, {
                name: 'Exterior (Arriba)',
                data: extraTempSeries,
                color: 'rgb(153, 102, 255)',
                lineWidth: 2,
                marker: { enabled: false },
                connectNulls: true
            }],
            tooltip: {
                ...commonOptions.tooltip,
                valueDecimals: 1,
                valueSuffix: '°C'
            }
        };
    }, [data, period]);

    if (!data) return null;

    if (!options) {
        return (
            <div className="flex items-center justify-center p-6 text-gray-500 bg-gray-50 rounded-lg h-96">
                No hay datos de temperatura disponibles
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

export default IndoorOutdoorTempChart;
