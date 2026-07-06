// Paleta de colores consistente para todos los charts
export const CHART_COLORS = {
    primary: 'rgb(75, 192, 192)',
    primaryTransparent: 'rgba(75, 192, 192, 0.1)',
    secondary: 'rgb(54, 162, 235)',
    secondaryTransparent: 'rgba(54, 162, 235, 0.2)',
    danger: 'rgb(255, 99, 132)',
    dangerTransparent: 'rgba(255, 99, 132, 0.1)',
    warning: 'rgb(255, 159, 64)',
    warningTransparent: 'rgba(255, 159, 64, 0.2)',
    success: 'rgb(75, 192, 192)',
    successTransparent: 'rgba(75, 192, 192, 0.2)',
    info: 'rgb(54, 162, 235)',
    infoTransparent: 'rgba(54, 162, 235, 0.1)',
    wind: '#36a2eb',
    windGust: '#ff6384',
    windDir: 'rgba(0, 99, 132, 0.7)',
    windDirBorder: 'rgba(0, 99, 132, 1)',
    rain: 'rgba(54, 162, 235, 0.7)',
    rainBorder: 'rgba(54, 162, 235, 1)',
    rainRate: 'rgba(255, 99, 132, 0.8)',
    rainRateBorder: 'rgba(255, 99, 132, 1)',
    tempMax: 'rgb(255, 99, 132)',
    tempMin: 'rgb(54, 162, 235)',
    average: 'rgba(255, 99, 132, 0.8)',
    et: 'rgb(75, 192, 75)',
    etTransparent: 'rgba(75, 192, 75, 0.2)',
    etBorder: 'rgba(75, 192, 75, 1)',
    radiation: 'rgba(255, 159, 64, 1)',
    radiationTransparent: 'rgba(255, 159, 64, 0.2)',
    uv: 'rgba(153, 102, 255, 1)',
    uvTransparent: 'rgba(153, 102, 255, 0.2)',
    maxSolarRad: 'rgba(255, 205, 86, 0.6)',
    maxSolarRadTransparent: 'rgba(255, 205, 86, 0.2)',
    sunshine: 'rgba(255, 193, 7, 1)', // Bright yellow/gold for sunshine
    sunshineTransparent: 'rgba(255, 193, 7, 0.2)'
};

// Helper para crear colores con transparencia personalizada
export const withOpacity = (rgb, opacity) => {
    const match = rgb.match(/\d+/g);
    if (!match || match.length < 3) return rgb;
    return `rgba(${match[0]}, ${match[1]}, ${match[2]}, ${opacity})`;
};

// Configuraciones de estilo por defecto para datasets
export const DEFAULT_LINE_STYLE = {
    borderWidth: 2,
    pointRadius: 2,
    pointHoverRadius: 5,
    tension: 0.4,
    fill: false
};

export const DEFAULT_FILLED_LINE_STYLE = {
    ...DEFAULT_LINE_STYLE,
    fill: true
};

export const DEFAULT_BAR_STYLE = {
    borderWidth: 1,
    barPercentage: 0.6,
    categoryPercentage: 0.8
};

export const DEFAULT_SCATTER_STYLE = {
    borderWidth: 1,
    pointRadius: 4,
    pointHoverRadius: 8
};

// Configuración común de elementos de línea
export const LINE_ELEMENT_CONFIG = {
    borderCapStyle: 'round',
    borderJoinStyle: 'round'
};
