import React from 'react';
import { TrendingUp, TrendingDown, Wind, Droplets, Gauge, Calendar } from 'lucide-react';
import { useTranslation } from 'react-i18next';

// Componente para mostrar un registro individual
function RecordItem({ icon: Icon, label, value, date, color = "blue", dateFormat = "alltime" }) {
    const { t } = useTranslation();
    const colorClasses = {
        red: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800",
        blue: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
        yellow: "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800",
        green: "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800",
        purple: "bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800"
    };

    let displayDate = date || t('records.noDate');
    if (typeof date === 'string' && date.match(/^\d{4}-\d{2}-\d{2}/)) {
        const [datePart, timePart] = date.split(' ');
        const [yyyy, mm, dd] = datePart.split('-');
        if (dateFormat === 'month') {
            displayDate = `${dd} ${timePart}`;
        } else if (dateFormat === 'year') {
            displayDate = `${dd}-${mm} ${timePart}`;
        } else {
            displayDate = `${dd}-${mm}-${yyyy} ${timePart}`;
        }
    }

    return (
        <div className={`p-4 rounded-lg border ${colorClasses[color]} transition-all hover:shadow-md`}>
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-3 w-full">
                    {Icon && <Icon className="w-5 h-5 text-gray-600 dark:text-gray-400 flex-shrink-0 mt-0.5" />}
                    <div className="flex-1">
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
                        <div className="flex items-center gap-1 mt-2">
                            <Calendar className="w-3 h-3 text-gray-400" />
                            <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
                                {displayDate}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Componente para una sección de récords
function RecordSection({ title, children }) {
    return (
        <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-800 dark:text-white border-b-2 border-gray-200 dark:border-gray-700 pb-2">
                {title}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {children}
            </div>
        </div>
    );
}

export default function Records({ today, month, year, alltime }) {
    const { t } = useTranslation();

    console.log("DEBUG: Records 'alltime' prop:", alltime);

    // Helper to normalize alltime data structure (sometimes it's flat, sometimes { data: ... })
    const safeAlltime = alltime?.data || alltime;
    // We expect an object now, so no array processing needed.
    const displayData = safeAlltime;

    if (!today || !month || !year) {
        return (
            <div className="w-full p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
                <p className="text-center text-gray-500 dark:text-gray-400">{t('records.loading')}</p>
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            {/* Header */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
                <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
                    {t('records.title')}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                    {t('records.subtitle')}
                </p>
            </div>

            {/* Récords de Todos los Tiempos */}
            {alltime && (
                <div className="bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-xl shadow-lg border-2 border-purple-300 dark:border-purple-700 p-6">
                    <h3 className="text-xl font-bold text-purple-900 dark:text-purple-300 mb-4 flex items-center gap-2">
                        <span className="text-2xl">🏆</span> {t('records.allTime')}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <RecordItem
                            icon={TrendingUp}
                            label={t('records.maxTempAbs')}
                            value={`${Number(displayData?.temperatures?.max || 0).toFixed(1)}°C`}
                            date={displayData?.temperatures?.maxtime}
                            color="red"
                        />
                        <RecordItem
                            icon={TrendingDown}
                            label={t('records.minTempAbs')}
                            value={`${Number(displayData?.temperatures?.min || 0).toFixed(1)}°C`}
                            date={displayData?.temperatures?.mintime}
                            color="blue"
                        />
                        <RecordItem
                            icon={Wind}
                            label={t('records.maxWindGust')}
                            value={`${Number(displayData?.wind?.max_gust || 0).toFixed(1)} km/h`}
                            date={displayData?.wind?.wmaxtime}
                            color="green"
                        />
                        <RecordItem
                            icon={Droplets}
                            label={t('records.maxDailyRain')}
                            value={displayData?.rain ? `${Number(displayData?.rain?.max_day || 0).toFixed(1)} mm` : '--'}
                            date={displayData?.rain?.max_day_time || ''}
                            color="blue"
                        />
                        <RecordItem
                            icon={Droplets}
                            label={t('records.maxRainRate')}
                            value={displayData?.rain ? `${Number(displayData?.rain?.max_rate || 0).toFixed(1)} mm/h` : '--'}
                            date={displayData?.rain?.rmaxtime || ''}
                            color="blue"
                        />
                        <RecordItem
                            icon={Gauge}
                            label={t('records.maxPressure')}
                            value={displayData?.pressure ? `${Number(displayData?.pressure?.max || 0).toFixed(1)} mb` : '--'}
                            date={displayData?.pressure?.maxtime || ''}
                            color="purple"
                        />
                    </div>
                </div>
            )}

            {/* Récords de Hoy */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
                <RecordSection title={t('records.today')}>
                    <RecordItem
                        icon={TrendingUp}
                        label={t('records.maxTemp')}
                        value={`${Number(today?.data?.temperatures?.max || 0).toFixed(1)}°C`}
                        date={today?.data?.temperatures?.maxtime}
                        color="red"
                    />
                    <RecordItem
                        icon={TrendingDown}
                        label={t('records.minTemp')}
                        value={`${Number(today?.data?.temperatures?.min || 0).toFixed(1)}°C`}
                        date={today?.data?.temperatures?.mintime}
                        color="blue"
                    />
                    <RecordItem
                        icon={Wind}
                        label={t('records.maxGust')}
                        value={`${Number(today?.data?.wind?.max_gust || 0).toFixed(1)} km/h`}
                        date={today?.data?.wind?.wmaxtime}
                        color="green"
                    />
                    <RecordItem
                        icon={Droplets}
                        label={t('records.totalRain')}
                        value={`${Number(today?.data?.rain?.total || 0).toFixed(1)} mm`}
                        color="blue"
                    />
                    <RecordItem
                        icon={Droplets}
                        label={t('records.maxIntensity')}
                        value={`${Number(today?.data?.rain?.max_rate || 0).toFixed(1)} mm/h`}
                        date={today?.data?.rain?.rmaxtime}
                        color="blue"
                    />
                </RecordSection>
            </div>

            {/* Récords del Mes */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
                <RecordSection title={t('records.month')}>
                    <RecordItem
                        icon={TrendingUp}
                        label={t('records.maxTemp')}
                        value={`${Number(month?.data?.temperatures?.max || 0).toFixed(1)}°C`}
                        date={month?.data?.temperatures?.maxtime}
                        color="red"
                        dateFormat="month"
                    />
                    <RecordItem
                        icon={TrendingDown}
                        label={t('records.minTemp')}
                        value={`${Number(month?.data?.temperatures?.min || 0).toFixed(1)}°C`}
                        date={month?.data?.temperatures?.mintime}
                        color="blue"
                        dateFormat="month"
                    />
                    <RecordItem
                        icon={Wind}
                        label={t('records.maxGust')}
                        value={`${Number(month?.data?.wind?.max_gust || 0).toFixed(1)} km/h`}
                        date={month?.data?.wind?.wmaxtime}
                        color="green"
                        dateFormat="month"
                    />
                    <RecordItem
                        icon={Droplets}
                        label={t('records.totalRain')}
                        value={`${Number(month?.data?.rain?.total || 0).toFixed(1)} mm`}
                        color="blue"
                        dateFormat="month"
                    />
                    <RecordItem
                        icon={Droplets}
                        label={t('records.maxIntensity')}
                        value={`${Number(month?.data?.rain?.max_rate || 0).toFixed(1)} mm/h`}
                        date={month?.data?.rain?.rmaxtime}
                        color="blue"
                        dateFormat="month"
                    />
                </RecordSection>
            </div>

            {/* Récords del Año */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6">
                <RecordSection title={t('records.year')}>
                    <RecordItem
                        icon={TrendingUp}
                        label={t('records.maxTemp')}
                        value={`${Number(year?.data?.temperatures?.max || 0).toFixed(1)}°C`}
                        date={year?.data?.temperatures?.maxtime}
                        color="red"
                        dateFormat="year"
                    />
                    <RecordItem
                        icon={TrendingDown}
                        label={t('records.minTemp')}
                        value={`${Number(year?.data?.temperatures?.min || 0).toFixed(1)}°C`}
                        date={year?.data?.temperatures?.mintime}
                        color="blue"
                        dateFormat="year"
                    />
                    <RecordItem
                        icon={Wind}
                        label={t('records.maxGust')}
                        value={`${Number(year?.data?.wind?.max_gust || 0).toFixed(1)} km/h`}
                        date={year?.data?.wind?.wmaxtime}
                        color="green"
                        dateFormat="year"
                    />
                    <RecordItem
                        icon={Droplets}
                        label={t('records.totalRain')}
                        value={`${Number(year?.data?.rain?.total || 0).toFixed(1)} mm`}
                        color="blue"
                        dateFormat="year"
                    />
                    <RecordItem
                        icon={Droplets}
                        label={t('records.maxIntensity')}
                        value={`${Number(year?.data?.rain?.max_rate || 0).toFixed(1)} mm/h`}
                        date={year?.data?.rain?.rmaxtime}
                        color="blue"
                        dateFormat="year"
                    />
                </RecordSection>
            </div>
        </div>
    );
}
