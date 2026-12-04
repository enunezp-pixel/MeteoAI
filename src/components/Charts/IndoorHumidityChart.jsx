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

        const toSeries = (key) => data.map(item => {
            const val = parseFloat(item[key]);
            return [new Date(item.timestamp || item.time).getTime(), isNaN(val) ? null : val];
        }).sort((a, b) => a[0] - b[0]);

        // Series for inHumidity
        const inHumidityData = toSeries('humInt');

        // Series for extraHumid1
        const extraHumid1Data = toSeries('extraHumid1');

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
