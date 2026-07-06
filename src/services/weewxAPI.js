import axios from "axios";

// Base URL for API calls. Default to empty (proxied) or environment variable.
const baseURL = import.meta.env.VITE_API_URL || '';

const api = axios.create({
    baseURL,
    timeout: 60000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Helper to fetch JSON from API
const fetchJson = async (endpoint) => {
    try {
        const res = await api.get(endpoint);
        return res.data;
    } catch (err) {
        console.error(`Fallo obteniendo ${endpoint}:`, err);
        throw err;
    }
};

export const getConfig = () => fetchJson('/api/config');

// --- Current Conditions & Stats ---

export const getCurrent = () => fetchJson('/api/current');

export const getDay = () => fetchJson('/api/day');

export const getWeek = () => fetchJson('/api/week');

export const getMonth = () => fetchJson('/api/month');

export const getYear = () => fetchJson('/api/year');

export const getAllTime = () => fetchJson('/api/alltime');

// --- Timeseries (Charts) ---

export const get24h = () => fetchJson('/api/last24h').then(data => {
    return data.last_24h || data;
});

export const getWeek_1h = () => fetchJson('/api/week-1h').then(data => {
    return data.data || data; // Matches new backend { data: [...] }
});

export const getMonth_1h = () => fetchJson('/api/month-1h').then(data => {
    return data.data || data;
});

export const getMonth_1d = () => fetchJson('/api/month-1d').then(data => {
    return data.data || data;
});

export const getYear_1d = () => fetchJson('/api/year-1d').then(data => {
    return data.data || data;
});

export const getAllTime_1d = () => fetchJson('/api/alltime-1d').then(data => {
    return data.data || data;
});

// --- Historical Data (Existing endpoints) ---

export const getHistory = (year, month) => {
    return api.get(`/api/history/${year}/${month}`).then(res => res.data);
};

export const getYearSummary = (year) => {
    return api.get(`/api/history/${year}/summary`).then(res => res.data);
};

export const getFullHistorySummary = () => {
    return api.get(`/api/history/summary/all`).then(res => res.data);
};

export const getAnnualHistory = async () => {
    try {
        const response = await api.get(`/api/history/annual`);
        return response.data;
    } catch (error) {
        console.error("Error fetching annual history:", error);
        throw error;
    }
};

export const getHistorica = async () => {
    try {
        const response = await api.get(`/api/historica`);
        return response.data;
    } catch (error) {
        console.error("Error fetching historical data:", error);
        return null;
    }
};
