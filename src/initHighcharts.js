import Highcharts from 'highcharts/highstock';
import Windbarb from 'highcharts/modules/windbarb';
import HighchartsMore from 'highcharts/highcharts-more';
import highchartsTheme from './components/Charts/HighchartsTheme';

// Initialize Highcharts modules safely
if (typeof Highcharts === 'object') {
    try {
        // --- 1. Spanish Localization ---
        Highcharts.setOptions({
            time: {
                useUTC: false
            },
            lang: {
                loading: 'Cargando...',
                months: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
                weekdays: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
                shortMonths: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
                rangeSelectorFrom: 'Desde',
                rangeSelectorTo: 'Hasta',
                rangeSelectorZoom: 'Período',
                resetZoom: 'Restablecer zoom',
                resetZoomTitle: 'Restablecer nivel de zoom 1:1',
                thousandsSep: '.',
                decimalPoint: ','
            }
        });

        // --- 2. Initialize Highcharts More (Polar, etc.) ---
        const initHighchartsMore = typeof HighchartsMore === 'function' ? HighchartsMore : HighchartsMore.default;

        if (Highcharts.seriesTypes && Highcharts.seriesTypes.packedbubble) {
            console.log('HighchartsMore already loaded via import');
        } else if (typeof initHighchartsMore === 'function') {
            initHighchartsMore(Highcharts);
            console.log('HighchartsMore manually initialized');
        } else {
            console.warn('HighchartsMore import failing:', HighchartsMore);
        }

        // --- 3. Initialize Windbarb ---
        const initWindbarb = typeof Windbarb === 'function' ? Windbarb : Windbarb.default;

        if (Highcharts.seriesTypes && Highcharts.seriesTypes.windbarb) {
            console.log('Windbarb module already loaded via import side-effect');
        } else if (typeof initWindbarb === 'function') {
            initWindbarb(Highcharts);
            console.log('Windbarb module manually initialized');
        } else {
            console.warn('Windbarb import is not a factory and not loaded. Import:', Windbarb);
        }

        Highcharts.setOptions(highchartsTheme);
        console.log('Highcharts (Stock) global init success');
    } catch (error) {
        console.error('Highcharts global init error:', error);
    }
}

export default Highcharts;

