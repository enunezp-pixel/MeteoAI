import React, { useMemo } from 'react';
import Highcharts from '../../initHighcharts';
import HighchartsReact from 'highcharts-react-official';
import { getCommonChartOptions } from '../../utils/highchartsSetup';
import { CHART_COLORS } from '../../utils/chartColors';
import { useTranslation } from 'react-i18next';

const IndoorHumidityChart = ({ data, period = 'day' }) => {
    const { t } = useTranslation();

    const options = useMemo(() => {
        if (!data || data.length === 0) return null;

        // Series for inHumidity
        const inHumidityData = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.humInt) || null
        ]).sort((a, b) => a[0] - b[0]);

        // Series for extraHumid1
        const extraHumid1Data = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.extraHumid1) || null
        ]).sort((a, b) => a[0] - b[0]);

        const commonOptions = getCommonChartOptions('Humedad Interior', 'line', data);

        return {
            ...commonOptions,
            yAxis: {
                ...commonOptions.yAxis,
                title: { text: 'Humedad (%)' },
                labels: { format: '{value}%' },
                min: 0,
                max: 100
            },
            series: [
                {
                    name: 'Humedad Interior',
                    data: inHumidityData,
                    color: CHART_COLORS.warning,
                    lineWidth: 2,
                    type: 'line',
                    marker: {
                        enabled: false,
                        states: {
                            hover: {
                                enabled: true,
                                radius: 4
                            }
                        }
                    }
                },
                {
                    name: 'Humedad Sensor Extra',
                    data: extraHumid1Data,
                    color: 'rgb(153, 102, 255)',
                    lineWidth: 2,
                    type: 'line',
                    marker: {
                        enabled: false,
                        states: {
                            hover: {
                                enabled: true,
                                radius: 4
                            }
                        }
                    }
                }
            ],
            tooltip: {
                ...commonOptions.tooltip,
                valueSuffix: '%',
                shared: true,
                crosshairs: true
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

export default IndoorHumidityChart;
