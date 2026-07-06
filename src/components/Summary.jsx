// src/components/Summary.jsx
import React from 'react';
import { useLiveSummary, useLiveMonthSummary } from '../hooks/useLiveSummary';
import { useMqttData } from '../services/Mqtt';
import { useTranslation } from 'react-i18next';

export default function Summary({ current, today, month, historica, e24h }) {
    const { t } = useTranslation();
    const { mqttData } = useMqttData();
    const liveToday = useLiveSummary(today);
    const liveMonth = useLiveMonthSummary(month, today);

    // Get current temperature from MQTT or fallback to current prop
    const currentTemp = mqttData?.outTemp_C ? parseFloat(mqttData.outTemp_C) : (current?.tempExt || 0);

    const formatWeatherTime = (timeStr, isMonthly) => {
        if (!timeStr || timeStr === '--:--') return '--:--';
        if (typeof timeStr !== 'string') timeStr = String(timeStr);
        return timeStr.replace(/[(),]/g, '').trim();
    };

    const getCompareColor = (value) => {
        if (value === undefined || value === null || value === '-') return 'text-gray-800 dark:text-gray-200';
        const numVal = parseFloat(value);
        if (isNaN(numVal)) return 'text-gray-800 dark:text-gray-200';

        if (numVal > currentTemp) return 'text-red-600 dark:text-red-500';
        if (numVal < currentTemp) return 'text-blue-600 dark:text-blue-400';
        return 'text-gray-800 dark:text-gray-200';
    };

    const getMonthAvgColor = (currentVal, historicalVal) => {
        if (!currentVal || !historicalVal) return 'text-gray-800 dark:text-gray-200';
        const current = parseFloat(currentVal);
        const historical = parseFloat(historicalVal);
        if (isNaN(current) || isNaN(historical)) return 'text-gray-800 dark:text-gray-200';

        if (current > historical) return 'text-red-600 dark:text-red-500';
        if (current < historical) return 'text-blue-600 dark:text-blue-400';
        return 'text-gray-800 dark:text-gray-200';
    };

    if (!liveToday) return null;

    return (
        <div className="w-full p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 transition-all hover:shadow-xl">

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
                {/* Tabla Hoy */}
                <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-700">
                    <div className="bg-blue-600/10 dark:bg-blue-500/10 p-2 text-center border-b border-blue-600/10 dark:border-blue-500/20">
                        <span className="text-sm font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">{t('summary.today')}</span>
                    </div>
                    <div className="p-2 md:p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm md:text-base">
                        <div className="text-gray-600 dark:text-gray-400">{t('summary.max')}:</div>
                        <div className="text-right">
                            <span className="font-bold text-yellow-600 dark:text-yellow-500">{Number(liveToday?.data?.temperatures?.max || 0).toFixed(1)}°C</span>
                            <span className="text-xs font-normal text-gray-400 block mt-0.5">{t('summary.max')} {formatWeatherTime(liveToday?.data?.temperatures?.maxtime, false)}</span>
                        </div>
                        <div className="text-gray-600 dark:text-gray-400">{t('summary.min')}:</div>
                        <div className="text-right">
                            <span className="font-bold text-blue-600 dark:text-blue-400">{Number(liveToday?.data?.temperatures?.min || 0).toFixed(1)}°C</span>
                            <span className="text-xs font-normal text-gray-400 block mt-0.5">{t('summary.min')} {formatWeatherTime(liveToday?.data?.temperatures?.mintime, false)}</span>
                        </div>

                        <div className="text-gray-600 dark:text-gray-400">{t('summary.historicalTemp')}:</div>
                        <div className={`text-right font-bold ${getCompareColor(historica?.tempHist)}`}>
                            {historica?.tempHist ? Number(historica.tempHist).toFixed(1) + '°C' : '-'}
                        </div>
                        <div className="text-gray-600 dark:text-gray-400">{t('summary.yesterday')}:</div>
                        <div className={`text-right font-bold ${getCompareColor(e24h?.[0]?.tempExt)}`}>
                            {e24h && e24h.length > 0 ? Number(e24h[0].tempExt ?? 0).toFixed(1) + '°C' : '-'}
                        </div>

                        {/* New Row: Mean Temp and Sun Hours */}
                        <div className="text-gray-600 dark:text-gray-400">{t('summary.meanTemp')}:</div>
                        <div className="text-right font-bold text-green-600 dark:text-green-500">
                            {Number(liveToday?.data?.temperatures?.avg || 0).toFixed(1)}°C
                        </div>
                        <div className="text-gray-600 dark:text-gray-400">{t('summary.sunHours')}:</div>
                        <div className="text-right font-bold text-orange-500 dark:text-orange-400">
                            {Number(liveToday?.data?.radiation?.hours || 0).toFixed(1)} h
                        </div>

                        <div className="text-gray-600 dark:text-gray-400">{t('summary.wind')}:</div>
                        <div className="text-right font-medium text-gray-800 dark:text-gray-200">
                            {Number(liveToday?.data?.wind?.avg_speed || 0).toFixed(1)} / <span className="font-bold">{Number(liveToday?.data?.wind?.max_gust || 0).toFixed(1)}</span> km/h
                            <span className="text-xs font-normal text-gray-400 block mt-0.5">{t('summary.max')} {formatWeatherTime(liveToday?.data?.wind?.wmaxtime, false)}</span>
                        </div>
                        <div className="text-gray-600 dark:text-gray-400">{t('summary.rain')}:</div>
                        <div className="text-right font-bold text-blue-500 dark:text-blue-400">
                            {Number(liveToday?.data?.rain?.total || 0).toFixed(2)} mm
                            <span className="text-xs font-normal text-gray-400 block mt-0.5">{t('summary.rainMax')} {Number(liveToday?.data?.rain?.max_rate || 0).toFixed(1)} mm/h ({formatWeatherTime(liveToday?.data?.rain?.rmaxtime, false)})</span>
                        </div>
                    </div>
                </div>

                {/* Tabla Mes (Stats updated via MQTT) */}
                <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-700">
                    <div className="bg-purple-600/10 dark:bg-purple-500/10 p-2 text-center border-b border-purple-600/10 dark:border-purple-500/20">
                        <span className="text-sm font-bold text-purple-600 dark:text-purple-400 uppercase tracking-widest">{t('summary.month')}</span>
                    </div>
                    <div className="p-2 md:p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm md:text-base">
                        <div className="text-gray-600 dark:text-gray-400">{t('summary.max')}:</div>
                        <div className="text-right">
                            <span className="font-bold text-yellow-600 dark:text-yellow-500">{Number(liveMonth?.data?.temperatures?.max || 0).toFixed(1)}°C</span>
                            <span className="text-xs font-normal text-gray-400 block mt-0.5">{t('summary.max')} {formatWeatherTime(liveMonth?.data?.temperatures?.maxtime, true)}</span>
                        </div>
                        <div className="text-gray-600 dark:text-gray-400">{t('summary.min')}:</div>
                        <div className="text-right">
                            <span className="font-bold text-blue-600 dark:text-blue-400">{Number(liveMonth?.data?.temperatures?.min || 0).toFixed(1)}°C</span>
                            <span className="text-xs font-normal text-gray-400 block mt-0.5">{t('summary.min')} {formatWeatherTime(liveMonth?.data?.temperatures?.mintime, true)}</span>
                        </div>

                        {/* Monthly Mean Row */}
                        <div className="text-gray-600 dark:text-gray-400 font-bold">{t('summary.meanTemp')}:</div>
                        <div className={`text-right font-bold ${getMonthAvgColor(liveMonth?.data?.temperatures?.avg, liveMonth?.data?.temperatures?.historical_avg)}`}>
                            {Number(liveMonth?.data?.temperatures?.avg || 0).toFixed(1)}°C
                        </div>
                        <div className="text-gray-600 dark:text-gray-400">{t('summary.historicalMean')}:</div>
                        <div className="text-right font-bold text-gray-800 dark:text-gray-200">
                            {liveMonth?.data?.temperatures?.historical_avg ? Number(liveMonth.data.temperatures.historical_avg).toFixed(1) + '°C' : '-'}
                        </div>

                        <div className="text-gray-600 dark:text-gray-400">{t('summary.avgMax')}:</div>
                        <div className="text-right font-bold text-yellow-600 dark:text-yellow-500">{Number(liveMonth?.data?.temperatures?.mean_max || 0).toFixed(1)}°C</div>
                        <div className="text-gray-600 dark:text-gray-400">{t('summary.avgMin')}:</div>
                        <div className="text-right font-bold text-blue-600 dark:text-blue-400">{Number(liveMonth?.data?.temperatures?.mean_min || 0).toFixed(1)}°C</div>

                        <div className="text-gray-600 dark:text-gray-400">{t('summary.wind')}:</div>
                        <div className="text-right font-medium text-gray-800 dark:text-gray-200">
                            {Number(liveMonth?.data?.wind?.avg_speed || 0).toFixed(1)} / <span className="font-bold">{Number(liveMonth?.data?.wind?.max_gust || 0).toFixed(1)}</span> km/h
                            <span className="text-xs font-normal text-gray-400 block mt-0.5">{t('summary.max')} {formatWeatherTime(liveMonth?.data?.wind?.wmaxtime, true)}</span>
                        </div>
                        <div className="text-gray-600 dark:text-gray-400">{t('summary.rain')}:</div>
                        <div className="text-right font-bold text-blue-500 dark:text-blue-400">
                            {Number(liveMonth?.data?.rain?.total || 0).toFixed(2)} mm
                            <span className="text-xs font-normal text-gray-400 block mt-0.5">{t('summary.rainMax')} {Number(liveMonth?.data?.rain?.max_rate || 0).toFixed(1)} mm/h ({formatWeatherTime(liveMonth?.data?.rain?.rmaxtime, true)})</span>
                        </div>

                        <div className="text-gray-600 dark:text-gray-400">{t('summary.lastRain')}:</div>
                        <div className="text-right font-bold text-yellow-600 dark:text-yellow-500">{liveMonth?.data?.rain?.ultimaLluvia || '-'}</div>
                        <div className="text-gray-600 dark:text-gray-400">{t('summary.rainDays')}:</div>
                        <div className="text-right font-bold text-blue-600 dark:text-blue-400">{Number(liveMonth?.data?.rain?.diasLluvia || 0)}</div>

                        <div className="text-gray-600 dark:text-gray-400">{t('summary.sunHours')}:</div>
                        <div className="text-right font-bold text-orange-500 dark:text-orange-400">{Number(liveMonth?.data?.radiation?.hours || 0).toFixed(1)} h</div>
                        <div className="col-span-2"></div>
                    </div>
                </div>
            </div>
        </div>
    );
}
