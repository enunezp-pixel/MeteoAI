export const CONFIG = {
    station: {
        name: "Santiago De Compostela",
        location: "Santiago De Compostela, Galicia",
        code: "15078"
    },
    thresholds: {
        rain: {
            active: 0.1,  // mm/h
            recent: 0.5   // mm
        },
        radiation: {
            low: 100,    // W/m²
            high: 400    // W/m²
        }
    },
    ui: {
        aqi: {
            value: 9,
            label: "bueno",
            colorClass: "text-green-600 dark:text-green-400"
        }
    }
};
