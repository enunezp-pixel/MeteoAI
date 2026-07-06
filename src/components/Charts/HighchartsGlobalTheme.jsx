import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Highcharts from '../../initHighcharts';

const HighchartsGlobalTheme = () => {
    const { t, i18n } = useTranslation();

    useEffect(() => {
        const months = t('charts.months', { returnObjects: true });
        const weekdays = t('charts.weekdays', { returnObjects: true });
        const shortMonths = t('charts.shortMonths', { returnObjects: true });

        Highcharts.setOptions({
            lang: {
                loading: t('charts.loading'),
                months: Array.isArray(months) ? months : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
                weekdays: Array.isArray(weekdays) ? weekdays : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
                shortMonths: Array.isArray(shortMonths) ? shortMonths : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
                rangeSelectorFrom: t('charts.rangeSelectorFrom'),
                rangeSelectorTo: t('charts.rangeSelectorTo'),
                rangeSelectorZoom: t('charts.rangeSelectorZoom'),
                resetZoom: t('charts.resetZoom'),
                resetZoomTitle: t('charts.resetZoomTitle'),
                thousandsSep: ['es', 'gl', 'pt', 'it'].some(l => i18n.language.startsWith(l)) ? '.' : ',',
                decimalPoint: ['es', 'gl', 'pt', 'it'].some(l => i18n.language.startsWith(l)) ? ',' : '.'
            }
        });
    }, [t, i18n.language]);

    return null;
};

export default HighchartsGlobalTheme;
