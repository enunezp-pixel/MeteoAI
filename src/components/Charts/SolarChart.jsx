import React, { useMemo } from 'react';
import Highcharts from '../../initHighcharts';
import HighchartsReact from 'highcharts-react-official';
import { getCommonChartOptions } from '../../utils/highchartsSetup';
import { CHART_COLORS } from '../../utils/chartColors';
import SunCalc from 'suncalc';
import { useTranslation } from 'react-i18next';

const SolarChart = ({ data, period = 'day', config }) => {
    const { t } = useTranslation();
    const LAT = config?.latitude || 42.8002;
    const LON = config?.longitude || -8.63527;

    const options = useMemo(() => {
        if (!data || data.length === 0) return null;

        // Data Series
        const radSeries = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.radiacion || item.radiation_Wpm2) || 0
        ]).sort((a, b) => a[0] - b[0]);

        const uvSeries = data.map(item => [
            new Date(item.timestamp || item.time).getTime(),
            parseFloat(item.UV || item.uv || item.UV_index) || 0
        ]).sort((a, b) => a[0] - b[0]);

        const maxRadSeries = data.map(item => {
            const time = new Date(item.timestamp || item.time);
            const sunPos = SunCalc.getPosition(time, LAT, LON);
            const altitude = sunPos.altitude;
            let maxRad = 0;
            if (altitude > 0) {
                maxRad = 1100 * Math.sin(altitude);
            }
            return [time.getTime(), maxRad];
        }).sort((a, b) => a[0] - b[0]);

        const commonOptions = getCommonChartOptions(t('charts.solar.title'), 'line', data);

        return {
            ...commonOptions,
            yAxis: [{ // Primary Axis: Radiation
                ...commonOptions.yAxis,
                title: {
                    text: `${t('charts.solar.radiation')} (W/m²)`,
                    style: { color: CHART_COLORS.radiation }
                },
                labels: {
                    format: '{value} W/m²',
                    style: { color: CHART_COLORS.radiation }
                },
                min: 0
            }, { // Secondary Axis: UV
                title: {
                    text: t('charts.solar.uv'),
                    style: { color: CHART_COLORS.uv }
                },
                opposite: true,
                min: 0,
                gridLineWidth: 0,
                labels: {
                    format: '{value}',
                    style: { color: CHART_COLORS.uv }
                }
            }],
            series: [{
                name: t('charts.solar.maxTheoretical'),
                type: 'area',
                yAxis: 0,
                data: maxRadSeries,
                color: CHART_COLORS.maxSolarRad,
                fillColor: CHART_COLORS.maxSolarRadTransparent,
                lineWidth: 1,
                marker: { enabled: false }
            }, {
                name: t('charts.solar.radiation'),
                type: 'line',
                yAxis: 0,
                data: radSeries,
                color: CHART_COLORS.radiation,
                lineWidth: 2,
                marker: { enabled: false }
            }, {
                name: t('charts.solar.uv'),
                type: 'line',
                yAxis: 1,
                data: uvSeries,
                color: CHART_COLORS.uv,
                lineWidth: 2,
                dashStyle: 'ShortDot',
                marker: { enabled: false }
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

export default SolarChart;
