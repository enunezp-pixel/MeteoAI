import { getConditionIcon, getDayName, formatDate } from './weatherUtils.js';

export const fetchAemetForecast = async (municipioCode, mode, apiKey, isRetry = false) => {
    if (!apiKey) throw new Error("AEMET API Key missing");

    const isHourly = mode === 'hourly';
    const endpointType = isHourly ? 'horaria' : 'diaria';

    console.log(`Iniciando fetch AEMET ${mode} para municipio:`, municipioCode, isRetry ? "(reintento)" : "");

    const API_URL = import.meta.env.VITE_API_URL || '';
    const cacheBuster = isRetry ? `?nocache=${Date.now()}` : '';
    const predictionUrl = `${API_URL}/api/proxy/aemet/prediccion/especifica/municipio/${endpointType}/${municipioCode}${cacheBuster}`;

    // First call to get the data URL
    const predictionResponse = await fetch(predictionUrl, {
        headers: {
            'Accept': 'application/json'
        }
    });

    if (!predictionResponse.ok) {
        throw new Error(`Error HTTP: ${predictionResponse.status} - ${predictionResponse.statusText}`);
    }

    const predictionData = await predictionResponse.json();

    if (predictionData.estado !== 200 || !predictionData.datos) {
        throw new Error(`AEMET: ${predictionData.descripcion || 'Error al obtener URL de predicción'}`);
    }

    // Second call to get actual data
    console.log(`Obteniendo datos ${mode} desde:`, predictionData.datos);
    const dataResponse = await fetch(predictionData.datos);

    if (!dataResponse.ok) {
        throw new Error('Error al obtener datos meteorológicos de AEMET');
    }

    const weatherData = await dataResponse.json();

    // Comprobar si los datos vinieron expirados (AEMET responde 200 con json { descripcion: "datos expirados", estado: 404 })
    if (weatherData && (weatherData.estado === 404 || weatherData.descripcion === 'datos expirados' || !Array.isArray(weatherData))) {
        if (!isRetry) {
            console.warn("Datos de AEMET expirados en caché backend, reintentando con enlace fresco...");
            return fetchAemetForecast(municipioCode, mode, apiKey, true);
        }
        throw new Error(`AEMET: ${weatherData?.descripcion || 'Datos no disponibles o expirados'}`);
    }

    console.log(`Datos meteorológicos ${mode} completos:`, weatherData);

    // Process data
    if (isHourly) {
        const processed = processHourlyAEMETData(weatherData[0]);
        if (!processed || processed.length === 0) {
            throw new Error('No se encontraron datos horarios en la respuesta de AEMET');
        }
        return processed;
    } else {
        const processed = processDailyAEMETData(weatherData[0]);
        if (!processed) {
            throw new Error('No se encontraron datos diarios en la respuesta de AEMET');
        }
        return processed;
    }
};

export const processDailyAEMETData = (aemetData) => {
    if (!aemetData || !aemetData.prediccion || !aemetData.prediccion.dia) {
        console.log('Datos AEMET incompletos');
        return null;
    }

    const prediccion = aemetData.prediccion;
    const nombreMunicipio = aemetData.nombre || "Municipio desconocido";
    const provincia = aemetData.provincia || "Provincia desconocida";
    const currentHour = new Date().getHours();

    let current6hPeriod = '00-06';
    if (currentHour >= 6 && currentHour < 12) current6hPeriod = '06-12';
    else if (currentHour >= 12 && currentHour < 18) current6hPeriod = '12-18';
    else if (currentHour >= 18) current6hPeriod = '18-24';

    const current12hPeriod = currentHour < 12 ? '00-12' : '12-24';

    const totalDias = prediccion.dia.length;
    const dailyForecast = prediccion.dia.map((dia, index) => {
        const isToday = index === 0;
        const tempMax = dia.temperatura?.maxima || 20;
        const tempMin = dia.temperatura?.minima || 10;

        // 1. Estado del cielo (código numérico y descripción)
        const estados = Array.isArray(dia.estadoCielo) ? dia.estadoCielo : [];
        let estadoCieloObj = null;

        if (isToday) {
            // Para hoy: preferir el periodo que coincida con la hora actual
            estadoCieloObj = estados.find(e => e.periodo === current6hPeriod && (e.value || e.descripcion))
                || estados.find(e => e.periodo === current12hPeriod && (e.value || e.descripcion))
                || estados.find(e => e.periodo === '00-24' && (e.value || e.descripcion))
                || [...estados].reverse().find(e => e.value || e.descripcion)
                || estados[0];
        } else {
            // Para días futuros: preferir '00-24' o el resumen global
            estadoCieloObj = estados.find(e => (!e.periodo || e.periodo === '00-24') && (e.value || e.descripcion))
                || estados.find(e => e.periodo === '12-24' && (e.value || e.descripcion))
                || estados.find(e => e.periodo === '06-18' && (e.value || e.descripcion))
                || estados.find(e => (e.value || e.descripcion))
                || estados[0];
        }

        const estadoCieloCode = estadoCieloObj?.value || null;
        const estadoCieloDesc = estadoCieloObj?.descripcion || (estadoCieloCode ? '' : 'Despejado');

        // 2. Probabilidad de precipitación (%)
        const probs = Array.isArray(dia.probPrecipitacion) ? dia.probPrecipitacion : [];
        let probPrecip = 0;

        if (isToday) {
            const probPeriod = probs.find(p => p.periodo === current6hPeriod && p.value !== undefined && p.value !== '')
                || probs.find(p => p.periodo === current12hPeriod && p.value !== undefined && p.value !== '');

            if (probPeriod && probPeriod.value !== undefined && probPeriod.value !== '') {
                probPrecip = parseInt(probPeriod.value, 10);
            } else {
                const validProbs = probs
                    .filter(p => p.periodo !== '00-24' && p.value !== undefined && p.value !== '')
                    .map(p => parseInt(p.value, 10))
                    .filter(v => !isNaN(v));
                probPrecip = validProbs.length > 0 ? Math.max(...validProbs) : (parseInt(probs[0]?.value, 10) || 0);
            }
        } else {
            const probDay = probs.find(p => (!p.periodo || p.periodo === '00-24') && p.value !== undefined && p.value !== '');
            if (probDay) {
                probPrecip = parseInt(probDay.value, 10) || 0;
            } else {
                const validProbs = probs.map(p => parseInt(p.value, 10)).filter(v => !isNaN(v));
                probPrecip = validProbs.length > 0 ? Math.max(...validProbs) : 0;
            }
        }

        // 3. Viento (velocidad)
        const vientos = Array.isArray(dia.viento) ? dia.viento : [];
        let vientoObj = null;
        if (isToday) {
            vientoObj = vientos.find(v => v.periodo === current6hPeriod && v.velocidad !== undefined)
                || vientos.find(v => v.periodo === current12hPeriod && v.velocidad !== undefined)
                || vientos.find(v => v.velocidad !== undefined)
                || vientos[0];
        } else {
            vientoObj = vientos.find(v => (!v.periodo || v.periodo === '00-24') && v.velocidad !== undefined)
                || vientos.find(v => v.velocidad !== undefined)
                || vientos[0];
        }
        const viento = parseInt(vientoObj?.velocidad, 10) || 10;

        const humedad = dia.humedadRelativa?.maxima || 60;
        const precipitacion = dia.precipitacion?.value || 0;

        let nombreDia;
        if (index === 0) {
            nombreDia = 'Hoy';
        } else if (index === 1) {
            nombreDia = 'Mañana';
        } else {
            const fecha = new Date(dia.fecha);
            nombreDia = getDayName(fecha.getDay());
        }

        return {
            day: nombreDia,
            date: formatDate(dia.fecha),
            high: tempMax,
            low: tempMin,
            condition: estadoCieloDesc || 'Despejado',
            icon: getConditionIcon(estadoCieloCode, estadoCieloDesc),
            pop: isNaN(probPrecip) ? 0 : probPrecip,
            wind: viento,
            humidity: humedad,
            rain: precipitacion
        };
    });

    return {
        location: `${nombreMunicipio}, ${provincia}`,
        lastUpdate: new Date().toLocaleString('es-ES'),
        diasTotales: totalDias,
        current: {
            temp: Math.round((dailyForecast[0].high + dailyForecast[0].low) / 2),
            condition: dailyForecast[0].condition,
            icon: dailyForecast[0].icon,
            high: dailyForecast[0].high,
            low: dailyForecast[0].low,
            humidity: dailyForecast[0].humidity,
            wind: dailyForecast[0].wind,
            pressure: 1015,
            rain: dailyForecast[0].rain
        },
        daily: dailyForecast
    };
};

export const processHourlyAEMETData = (aemetData) => {
    if (!aemetData || !aemetData.prediccion || !Array.isArray(aemetData.prediccion.dia)) {
        return [];
    }

    const hourlyForecast = [];
    const dias = aemetData.prediccion.dia;

    // Process approx first 48h (first 2 days)
    dias.slice(0, 2).forEach((dia) => {
        const fechaDia = dia.fecha ? dia.fecha.split('T')[0] : '';
        const estados = Array.isArray(dia.estadoCielo) ? dia.estadoCielo : [];
        const temperaturas = Array.isArray(dia.temperatura) ? dia.temperatura : [];
        const precipitaciones = Array.isArray(dia.precipitacion) ? dia.precipitacion : [];
        const vientos = Array.isArray(dia.vientoAndRachaMax) ? dia.vientoAndRachaMax : [];

        estados.forEach((estado) => {
            const hora = estado.periodo; // "01", "02" ...
            if (!hora) return;

            const tempObj = temperaturas.find(t => t.periodo === hora);
            const temp = tempObj && tempObj.value !== undefined && tempObj.value !== ''
                ? parseInt(tempObj.value, 10)
                : null;

            const precipObj = precipitaciones.find(p => p.periodo === hora);
            const precip = precipObj && precipObj.value !== undefined && precipObj.value !== ''
                ? parseFloat(precipObj.value)
                : 0;

            // En vientoAndRachaMax vienen objetos de viento y de racha para el mismo periodo.
            // Buscamos prioritariamente el que tiene velocidad/direccion.
            const vientoObj = vientos.find(v => v.periodo === hora && (v.velocidad !== undefined || v.direccion !== undefined))
                || vientos.find(v => v.periodo === hora);

            let vientoVel = 0;
            let vientoDir = '';
            if (vientoObj) {
                if (Array.isArray(vientoObj.velocidad) && vientoObj.velocidad.length > 0) {
                    vientoVel = parseInt(vientoObj.velocidad[0], 10) || 0;
                } else if (vientoObj.velocidad !== undefined) {
                    vientoVel = parseInt(vientoObj.velocidad, 10) || 0;
                } else if (vientoObj.value !== undefined) {
                    vientoVel = parseInt(vientoObj.value, 10) || 0;
                }

                if (Array.isArray(vientoObj.direccion) && vientoObj.direccion.length > 0) {
                    vientoDir = vientoObj.direccion[0] || '';
                } else if (typeof vientoObj.direccion === 'string') {
                    vientoDir = vientoObj.direccion;
                }
            }

            if (temp !== null && !isNaN(temp)) {
                hourlyForecast.push({
                    fullDate: `${fechaDia}T${hora}:00:00`,
                    time: `${hora}:00`,
                    temp: temp,
                    condition: estado.descripcion || '',
                    icon: getConditionIcon(estado.value, estado.descripcion),
                    rain: isNaN(precip) ? 0 : precip,
                    wind: vientoVel,
                    windDir: vientoDir
                });
            }
        });
    });

    // Filter past hours if today (usando fecha local, no UTC)
    const now = new Date();
    const currentHour = now.getHours();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayDate = `${year}-${month}-${day}`;

    const filtered = hourlyForecast.filter(h => {
        const forecastDate = h.fullDate.slice(0, 10);
        const forecastHour = parseInt(h.time.split(':')[0], 10);

        if (forecastDate === todayDate) {
            return forecastHour >= currentHour;
        }
        return forecastDate > todayDate;
    });

    // Si el filtro eliminó todo (por ejemplo, tarde por la noche), devolvemos las que haya
    return filtered.length > 0 ? filtered : hourlyForecast;
};
