import { useState, useEffect } from 'react';
import { useMqttData } from '../services/Mqtt';
import { normalizeData } from '../utils/chartDataUtils';
import { getWeek_1h, getMonth_1h, getYear_1d, getAllTime_1d } from '../services/weewxAPI';

export const useChartData = (initialData) => {
    const [activeTab, setActiveTab] = useState('day'); // 'day', 'week', 'month', 'year'
    const { mqttData } = useMqttData();
    const [liveData, setLiveData] = useState({ day: [] });
    const [cachedData, setCachedData] = useState({ week: null, month: null, year: null, all: null });
    const [loading, setLoading] = useState(false);

    // Update liveData when initialData prop changes
    useEffect(() => {
        if (initialData) {
            setLiveData(initialData);
        }
    }, [initialData]);

    useEffect(() => {
        if (!mqttData || activeTab !== 'day') return;

        const newDataPoint = {
            timestamp: new Date().toISOString(),
            time: new Date().toISOString(),
            tempExt: parseFloat(mqttData['outTemp_C']) || 0,
            tempInt: parseFloat(mqttData['inTemp_C']) || 0,
            extraTemp1: parseFloat(mqttData['extraTemp1_C']) || 0,
            Humedad: parseFloat(mqttData['outHumidity']) || 0,
            humInt: parseFloat(mqttData['inHumidity']) || 0,
            extraHumid1: parseFloat(mqttData['extraHumid1']) || 0,
            barometro: parseFloat(mqttData['barometer_mbar']) || 0,
            velViento: parseFloat(mqttData['windSpeed_kph']) || 0,
            Rafaga: parseFloat(mqttData['windGust_kph']) || 0,
            windDir: parseFloat(mqttData['windDir']) || 0,
            lluvia: parseFloat(mqttData['rain_mm']) || 0,
            intLluvia: parseFloat(mqttData['rainRate_mm_per_hr']) || 0,
            radiacion: parseFloat(mqttData['radiation_Wpm2']) || 0,
            UV: parseFloat(mqttData['uv']) || 0,
            horasSol: parseFloat(mqttData['sunshine']) || parseFloat(mqttData['horasSol']) || 0
        };

        setLiveData(prev => {
            // Get current day data array
            let currentDayData = [];

            if (Array.isArray(prev.day)) {
                currentDayData = prev.day;
            } else if (prev.day?.last_24h && Array.isArray(prev.day.last_24h)) {
                currentDayData = prev.day.last_24h;
            } else if (prev.day?.data && Array.isArray(prev.day.data)) {
                currentDayData = prev.day.data;
            }

            // Calculate rain delta (MQTT value is Daily Total, we need Interval Delta)
            const currentAccumulated = currentDayData.reduce((acc, item) => acc + (parseFloat(item.rain || item.rain_total || item.dailyRain) || 0), 0);
            const mqttTotal = parseFloat(mqttData['rain_mm']) || 0;
            let rainDelta = mqttTotal - currentAccumulated;

            // Sanity check: ignore negative (reset) or tiny floating point diffs
            if (rainDelta < 0.01) rainDelta = 0;

            // Clone newDataPoint to avoid mutating the original object created outside (though it is created fresh each effect run)
            const pointToAdd = { ...newDataPoint, rain: rainDelta };

            // Append new point and keep only last 300 readings
            const updatedDayData = [...currentDayData, pointToAdd].slice(-300);

            return {
                ...prev,
                day: updatedDayData
            };
        });
    }, [mqttData, activeTab]);

    // Lazy load data on tab change
    useEffect(() => {
        const loadData = async () => {
            if (activeTab === 'day') return; // Handled by liveData

            // Check if already cached
            if (activeTab === 'week' && cachedData.week) return;
            if (activeTab === 'month' && cachedData.month) return;
            if (activeTab === 'year' && cachedData.year) return;
            if (activeTab === 'all' && cachedData.all) return;

            setLoading(true);
            try {
                let res = null;
                if (activeTab === 'week') {
                    res = await getWeek_1h();
                    setCachedData(prev => ({ ...prev, week: res }));
                } else if (activeTab === 'month') {
                    res = await getMonth_1h();
                    setCachedData(prev => ({ ...prev, month: res }));
                } else if (activeTab === 'year') {
                    res = await getYear_1d();
                    setCachedData(prev => ({ ...prev, year: res }));
                } else if (activeTab === 'all') {
                    res = await getAllTime_1d();
                    setCachedData(prev => ({ ...prev, all: res }));
                }
            } catch (e) {
                // Silent fail - data will retry on next tab change
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [activeTab]); // Removed cachedData to prevent infinite loop

    // Helper to get correct data array based on active tab
    const getChartData = () => {
        let rawData;
        switch (activeTab) {
            case 'day':
                if (Array.isArray(liveData?.day)) {
                    rawData = liveData.day;
                } else if (liveData?.day?.last_24h && Array.isArray(liveData.day.last_24h)) {
                    rawData = liveData.day.last_24h;
                } else if (liveData?.day?.data && Array.isArray(liveData.day.data)) {
                    rawData = liveData.day.data;
                } else {
                    rawData = [];
                }
                break;
            case 'week':
                rawData = cachedData.week || [];
                break;
            case 'month':
                rawData = cachedData.month || [];
                break;
            case 'year':
                rawData = cachedData.year || [];
                break;
            case 'all':
                rawData = cachedData.all || [];
                break;
            default:
                rawData = [];
        }

        // Validate rawData is array
        if (!Array.isArray(rawData)) {
            return [];
        }

        // Normalize data
        const normalized = normalizeData(rawData);
        return Array.isArray(normalized) ? normalized : [];
    };

    return {
        activeTab,
        setActiveTab,
        currentData: getChartData(),
        hasData: (liveData && activeTab === 'day' && getChartData().length > 0) || (activeTab !== 'day' && getChartData().length > 0),
        loading
    };
};
