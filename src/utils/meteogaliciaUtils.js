
/**
 * Utility functions for MeteoGalicia API
 */

// Mapping of MeteoGalicia 'ceo' (sky state) codes to our internal icon names
// Codes >= 200 are generally night versions
const meteoGaliciaIconMap = {
    // Day codes (1xx)
    101: 'sun',               // Despejado
    102: 'cloud-sun',         // Nubes altas
    103: 'cloud-sun',         // Nubes y claros
    104: 'cloud',             // Nublado
    105: 'cloud',             // Cubierto
    106: 'fog',               // Niebla
    107: 'rain',              // Lluvia débil
    108: 'rain',              // Lluvia
    109: 'rain',              // Lluvia fuerte
    110: 'rain',              // Llovizna
    111: 'rain',              // Lluvia
    112: 'cloud-rain',        // Chubascos
    113: 'storm',             // Tormenta
    114: 'snow',              // Nieve
    115: 'snow',              // Nieve
    116: 'snow',              // Nieve
    117: 'rain',              // Lluvia
    118: 'cloud-sun',         // Nubes y claros (Alternative?)
    119: 'cloud',             // Nublado
    120: 'storm',             // Tormenta
    121: 'storm',             // Tormenta

    // Night codes (2xx) - Mapping to night versions or generic
    201: 'clear-night',       // Despejado
    202: 'partly-cloudy-night',
    203: 'partly-cloudy-night',
    204: 'cloud',
    205: 'cloud',
    206: 'fog',
    207: 'rain',
    208: 'rain',
    209: 'rain',
    210: 'rain',
    211: 'rain',
    212: 'cloud-rain',
    213: 'storm',
    214: 'snow',
    215: 'snow',
    216: 'snow',
    217: 'rain',
    218: 'partly-cloudy-night',
    219: 'cloud',
    220: 'storm',
    221: 'storm'
};

const getMeteoGaliciaIcon = (code) => {
    // Check direct map
    if (meteoGaliciaIconMap[code]) return meteoGaliciaIconMap[code];

    // Fallback logic
    if (code >= 200) return 'partly-cloudy-night'; // Generic night
    return 'cloud-sun'; // Generic day
};

const getConditionText = (code) => {
    // Optional: Add text descriptions if needed, currently reusing icons for UI
    // We can expand this later
    return "";
};

export const fetchMeteoGaliciaData = async (concelloCode) => {
    try {
        // URLs for Short Term and Medium Term (Using Proxy)
        const API_URL = import.meta.env.VITE_API_URL || '';
        const urlShort = `${API_URL}/api/proxy/meteogalicia/mgrss/predicion/jsonPredConcellos.action?idConc=${concelloCode}`;
        const urlMedium = `${API_URL}/api/proxy/meteogalicia/mgrss/predicion/jsonPredMedioPrazo.action?idConc=${concelloCode}`;

        // Fetch in parallel
        const [resShort, resMedium] = await Promise.all([
            fetch(urlShort),
            fetch(urlMedium)
        ]);

        if (!resShort.ok) throw new Error(`HTTP Error Short Term: ${resShort.status}`);

        // Medium term might fail or be empty, we handle it gracefully? 
        // For now assume it works or throw if critical. Usually if short works, we want to show at least that.
        // Let's allow medium term to fail silently if needed, but for now strict checking.
        if (!resMedium.ok) console.warn(`HTTP Error Medium Term: ${resMedium.status}`);

        const dataShort = await resShort.json();
        const dataMedium = resMedium.ok ? await resMedium.json() : null;

        return processMergeMeteoGalicia(dataShort, dataMedium);
    } catch (error) {
        console.error("Error fetching MeteoGalicia data:", error);
        throw error;
    }
};

const processMergeMeteoGalicia = (dataShort, dataMedium) => {
    if (!dataShort || !dataShort.predConcello) {
        throw new Error("Invalid MeteoGalicia Short Term data");
    }

    const { listaPredDiaConcello, nome } = dataShort.predConcello;

    // Process Short Term (Days 0-3 approx)
    let combinedForecast = listaPredDiaConcello.map((dia, index) => {
        const date = new Date(dia.dataPredicion);
        const skyCode = dia.ceoDia || dia.ceo.tarde || dia.ceo.manha;

        const pop = Math.max(
            dia.pchoiva.manha || 0,
            dia.pchoiva.tarde || 0,
            dia.pchoiva.noite || 0
        );

        // Wind direction (approx)
        const windDir = dia.vento?.tarde || dia.vento?.manha || 0;

        return {
            day: getDayName(date),
            date: formatDate(date),
            fullDate: dia.dataPredicion, // Keep for deduplication
            high: dia.tMax,
            low: dia.tMin,
            condition: "",
            icon: getMeteoGaliciaIcon(skyCode),
            pop: pop,
            wind: 0, // Placeholder
            windDir: windDir,
            humidity: 0,
            rain: 0
        };
    });

    // Process Medium Term (Days 4+ usually)
    if (dataMedium && dataMedium.predMPrazo && dataMedium.predMPrazo.listaPredDiaMPrazo) {
        const mediumDays = dataMedium.predMPrazo.listaPredDiaMPrazo.map(dia => {
            const date = new Date(dia.dataPredicion);

            // Determine best sky condition based on probability
            // icoCeo1, icoCeo2, icoCeo3 and their probs
            let bestCode = dia.icoCeo1;
            let maxProb = dia.probIcoCeo1;

            if (dia.probIcoCeo2 > maxProb) {
                maxProb = dia.probIcoCeo2;
                bestCode = dia.icoCeo2;
            }
            if (dia.probIcoCeo3 > maxProb) {
                maxProb = dia.probIcoCeo3;
                bestCode = dia.icoCeo3;
            }

            // Probability of Precipitation? 
            // The API doesn't seem to give % rain directly for medium term, 
            // only prob of the "sky state" (which might include rain icons).
            // We can assume if the best icon is rain-related, prob is high?
            // Or just leave as 0/unknown. 
            // Actually, if condition contains rain, pop is effectively the prob of that condition?
            // Let's map pop to the prob of the winning condition IF it's a rain condition.
            let pop = 0;
            // Very rough heuristic:
            if ([107, 108, 109, 110, 111, 112, 113, 117, 120, 121].includes(bestCode)) {
                pop = maxProb;
            }

            return {
                day: getDayName(date),
                date: formatDate(date),
                fullDate: dia.dataPredicion,
                high: dia.tMax,
                low: dia.tMin,
                condition: "",
                icon: getMeteoGaliciaIcon(bestCode),
                pop: pop,
                wind: 0,
                windDir: dia.icoVento,
                humidity: 0,
                rain: 0
            };
        });

        // Merge and Deduplicate
        // Medium term sometimes overlaps with Short term?
        // Usually Short is days 0,1,2,3. Medium is 4,5,6,7...
        // We use fullDate to check.
        mediumDays.forEach(mDay => {
            const exists = combinedForecast.some(sDay => sDay.fullDate.split('T')[0] === mDay.fullDate.split('T')[0]);
            if (!exists) {
                combinedForecast.push(mDay);
            }
        });
    }

    if (combinedForecast.length === 0) return null;

    // Helper to format consistent with component expectation
    return {
        location: `${nome}, Galicia`,
        lastUpdate: new Date().toLocaleString('es-ES'),
        current: {
            temp: Math.round((combinedForecast[0].high + combinedForecast[0].low) / 2),
            condition: combinedForecast[0].condition,
            icon: combinedForecast[0].icon,
            high: combinedForecast[0].high,
            low: combinedForecast[0].low,
            humidity: 0,
            wind: 0,
            pressure: 1015,
            rain: 0
        },
        daily: combinedForecast
    };
};

// Helper functions for formatting
const getDayName = (date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const check = new Date(date);
    check.setHours(0, 0, 0, 0);

    const diff = (check - today) / (1000 * 60 * 60 * 24);

    if (diff === 0) return 'Hoy';
    if (diff === 1) return 'Mañana';

    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    return days[date.getDay()];
};

const formatDate = (date) => {
    return `${date.getDate()}/${date.getMonth() + 1}`;
};
