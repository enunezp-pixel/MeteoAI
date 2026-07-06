
const highchartsTheme = {
    colors: [
        "#facc15", // yellow-400 (Temperature)
        "#60a5fa", // blue-400 (Humidity/Rain)
        "#34d399", // emerald-400 (Wind)
        "#f87171", // red-400
        "#a78bfa", // violet-400
        "#f472b6", // pink-400
        "#fb923c", // orange-400
        "#9ca3af"  // gray-400
    ],
    chart: {
        backgroundColor: 'transparent',
        style: {
            fontFamily: 'Inter, system-ui, sans-serif'
        }
    },
    title: {
        style: {
            color: '#e5e7eb', // gray-200
            fontSize: '16px',
            fontWeight: '500'
        }
    },
    subtitle: {
        style: {
            color: '#9ca3af' // gray-400
        }
    },
    xAxis: {
        gridLineWidth: 0,
        lineColor: '#374151', // gray-700
        tickColor: '#374151',
        labels: {
            style: {
                color: '#9ca3af'
            }
        },
        title: {
            style: {
                color: '#9ca3af'
            }
        }
    },
    yAxis: {
        gridLineColor: '#374151', // gray-700
        gridLineWidth: 1,
        minorGridLineColor: '#374151',
        lineColor: '#374151',
        tickColor: '#374151',
        labels: {
            style: {
                color: '#9ca3af'
            }
        },
        title: {
            style: {
                color: '#9ca3af'
            }
        }
    },
    tooltip: {
        backgroundColor: 'rgba(17, 24, 39, 0.95)', // gray-900
        borderColor: '#374151', // gray-700
        style: {
            color: '#f3f4f6' // gray-100
        },
        headerFormat: '<span style="font-size: 10px">{point.key}</span><br/>'
    },
    plotOptions: {
        series: {
            borderWidth: 0,
            marker: {
                enabled: false,
                states: {
                    hover: {
                        enabled: true
                    }
                }
            }
        },
        column: {
            borderWidth: 0,
            borderRadius: 2
        },
        area: {
            fillOpacity: 0.3
        }
    },
    legend: {
        itemStyle: {
            color: '#d1d5db' // gray-300
        },
        itemHoverStyle: {
            color: '#f3f4f6' // gray-100
        },
        itemHiddenStyle: {
            color: '#4b5563' // gray-600
        }
    },
    credits: {
        enabled: false
    }
};

export default highchartsTheme;
