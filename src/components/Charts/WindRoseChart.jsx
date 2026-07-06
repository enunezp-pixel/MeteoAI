import React, { useMemo } from 'react';
import Highcharts from '../../initHighcharts';
import HighchartsReact from 'highcharts-react-official';
// HighchartsMore is now initialized globally in src/initHighcharts.js
import { getCommonChartOptions } from '../../utils/highchartsSetup';
import { CHART_COLORS } from '../../utils/chartColors';

const WindRoseChart = ({ data }) => {
    // Definición de rangos de velocidad (km/h) y colores
    const speedRanges = [
        { min: 0, max: 2, color: '#e0e0e0', name: '< 2 km/h' },       // Calma
        { min: 2, max: 10, color: '#36a2eb', name: '2-10 km/h' },     // Flojo
        { min: 10, max: 20, color: '#4bc0c0', name: '10-20 km/h' },   // Brisa
        { min: 20, max: 30, color: '#ffce56', name: '20-30 km/h' },   // Viento
        { min: 30, max: 50, color: '#ff9f40', name: '30-50 km/h' },   // Fuerte
        { min: 50, max: 999, color: '#ff6384', name: '> 50 km/h' }    // Temporal
    ];

    const processedData = useMemo(() => {
        if (!data || data.length === 0) return null;

        const labels = [
            'N', 'NNE', 'NE', 'ENE',
            'E', 'ESE', 'SE', 'SSE',
            'S', 'SSW', 'SW', 'WSW',
            'W', 'WNW', 'NW', 'NNW'
        ];

        // Inicializar estructura: 6 series (rangos) x 16 sectores
        // binsData[binIndex][sectorIndex] = count
        const binsData = speedRanges.map(() => Array(16).fill(0));
        let validPoints = 0;

        data.forEach(item => {
            const dir = parseFloat(item.windDir);
            const speed = parseFloat(item.velViento || item.windSpeed) || 0; // Asumir 0 si null

            if (!isNaN(dir)) {
                // Calcular sector (0-15)
                const normalizedDir = ((dir % 360) + 360) % 360;
                const sectorIndex = Math.floor(((normalizedDir + 11.25) % 360) / 22.5);

                // Encontrar rango de velocidad
                let binIndex = speedRanges.findIndex(r => speed >= r.min && speed < r.max);
                if (binIndex === -1) binIndex = speedRanges.length - 1; // Fallback al último (max)

                binsData[binIndex][sectorIndex]++;
                validPoints++;
            }
        });

        if (validPoints === 0) return null;

        // Convertir a formato Series de Highcharts
        const series = speedRanges.map((range, i) => ({
            name: range.name,
            data: binsData[i],
            color: range.color,
            pointPlacement: 'on'
        }));

        // Invertir orden para que los más rápidos salgan "fuera" o según preferencia de stack
        // Highcharts stack normal: primera serie abajo (centro). 
        // Queremos < 2 en el centro, > 50 fuera. El orden actual (0..N) hace exactamente eso.

        return { labels, series, total: validPoints };
    }, [data]);

    const options = useMemo(() => {
        if (!processedData) return null;

        const commonOptions = getCommonChartOptions('Rosa de los Vientos', 'column');

        return {
            ...commonOptions,
            chart: {
                polar: true,
                type: 'column',
                backgroundColor: 'transparent'
            },
            title: {
                text: 'Rosa de los Vientos (Distribución)',
                align: 'center'
            },
            pane: {
                size: '90%'
            },
            xAxis: {
                categories: processedData.labels,
                tickmarkPlacement: 'on',
                lineWidth: 0,
                gridLineWidth: 1, // Mostrar los 16 radios
                gridLineColor: 'rgba(0,0,0,0.1)'
            },
            yAxis: {
                min: 0,
                endOnTick: false,
                showLastLabel: true,
                title: { text: null },
                labels: { enabled: true, formatter: (ctx) => `${ctx.value}` },
                reversedStacks: false,
                tickAmount: 8, // 8 Círculos concéntricos
                gridLineWidth: 1
            },
            legend: {
                enabled: true,
                align: 'right',
                verticalAlign: 'top',
                layout: 'vertical',
                reversed: true // Para mostrar los vientos fuertes arriba en la leyenda
            },
            plotOptions: {
                column: {
                    stacking: 'normal',
                    shadow: false,
                    borderWidth: 0.5,
                    borderColor: '#333'
                }
            },
            series: processedData.series,
            tooltip: {
                shared: true,
                formatter: function () {
                    const totalSector = this.points.reduce((sum, p) => sum + p.y, 0);
                    const totalChart = processedData.total;
                    const percentSector = ((totalSector / totalChart) * 100).toFixed(1);

                    let tooltip = `<b>${this.x}</b> (${percentSector}% del total)<br/>`;

                    this.points.forEach(p => {
                        if (p.y > 0) {
                            tooltip += `<span style="color:${p.series.color}">\u25CF</span> ${p.series.name}: ${p.y}<br/>`;
                        }
                    });

                    tooltip += `Total: ${totalSector} lecturas`;
                    return tooltip;
                }
            }
        };
    }, [processedData]);

    if (!data) return null;

    if (!processedData) {
        return (
            <div className="flex flex-col items-center justify-center p-6 text-gray-500 bg-gray-50 rounded-lg h-96 text-center">
                <p>Sin datos de dirección de viento disponibles para este periodo.</p>
                <p className="text-xs mt-2 text-gray-400">(Solo disponible en vista 24h o si WeeWX está configurado para ello)</p>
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

export default WindRoseChart;
