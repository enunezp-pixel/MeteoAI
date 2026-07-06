import React, { useMemo } from 'react';
import Highcharts from '../../initHighcharts';
import HighchartsReact from 'highcharts-react-official';
import { getCommonChartOptions } from '../../utils/highchartsSetup';
import { CHART_COLORS } from '../../utils/chartColors';
import { calculateAccumulation } from '../../utils/chartHelpers';

const ETChart = ({ data, period = 'day' }) => {
    const options = useMemo(() => {
        if (!data || data.length === 0) return null;

        const etAccumulated = calculateAccumulation(data, 'ET');
        const isHistory = period === 'month' || period === 'year';
        const barLabel = isHistory ? 'ET Diaria' : 'ET';

        const accumulatedSeries = data.map((item, index) => [
            new Date(item.timestamp || item.time).getTime(),
            etAccumulated[index]
        ]).sort((a, b) => a[0] - b[0]);

        const rateSeries = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.ET || item.et) || 0
        ]).sort((a, b) => a[0] - b[0]);

        const commonOptions = getCommonChartOptions('Evapotranspiración (ET)', 'area', data);

        return {
            ...commonOptions,
            yAxis: [{ // Left Axis: Accumulated
                ...commonOptions.yAxis,
                title: {
                    text: 'Acumulado (mm)',
                    style: { color: CHART_COLORS.et }
                },
                labels: {
                    format: '{value} mm',
                    style: { color: CHART_COLORS.et }
                },
                min: 0
            }, { // Right Axis: Rate
                title: {
                    text: `${barLabel} (mm)`,
                    style: { color: CHART_COLORS.et }
                },
                opposite: true,
                min: 0,
                gridLineWidth: 0,
                labels: {
                    format: '{value} mm',
                    style: { color: CHART_COLORS.et }
                }
            }],
            series: [{
                name: 'Acumulado',
                type: 'area',
                yAxis: 0,
                data: accumulatedSeries,
                color: CHART_COLORS.et,
                fillColor: CHART_COLORS.etTransparent,
                lineWidth: 2,
                marker: { enabled: false }
            }, {
                name: barLabel,
                type: 'column',
                yAxis: 1,
                data: rateSeries,
                color: CHART_COLORS.et,
                borderColor: CHART_COLORS.etBorder,
                tooltip: {
                    valueSuffix: ' mm'
                }
            }]
        };
    }, [data, period]);

    if (!data) return null;

    if (!options) {
        return (
            <div className="flex items-center justify-center p-6 text-gray-500 bg-gray-50 rounded-lg h-96">
                No hay datos de ET disponibles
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

export default ETChart;
