import { getConditionIcon, getDayName, formatDate } from './weatherUtils';

export const fetchAemetForecast = async (municipioCode, mode, apiKey) => {
    if (!apiKey) throw new Error("AEMET API Key missing");

    const isHourly = mode === 'hourly';
    const endpointType = isHourly ? 'horaria' : 'diaria';

    console.log(`Iniciando fetch AEMET ${mode} para municipio:`, municipioCode);

    const API_URL = import.meta.env.VITE_API_URL || '';
    console.log("API:", API_URL);
    const predictionUrl = `${API_URL}/api/proxy/aemet/prediccion/especifica/municipio/${endpointType}/${municipioCode}`;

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

    if (predictionData.estado !== 200) {
        throw new Error(`AEMET: ${predictionData.descripcion}`);
    }

    // Second call to get actual data
    console.log(`Obteniendo datos ${mode} desde:`, predictionData.datos);
    const dataResponse = await fetch(predictionData.datos);

    if (!dataResponse.ok) {
        throw new Error('Error al obtener datos meteorológicos');
    }

    const weatherData = await dataResponse.json();
    console.log(`Datos meteorológicos ${mode} completos:`, weatherData);

    // Process data
    if (isHourly) {
        return processHourlyAEMETData(weatherData[0]);
    } else {
        return processDailyAEMETData(weatherData[0]);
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

    const totalDias = prediccion.dia.length;
    const dailyForecast = prediccion.dia.map((dia, index) => {
        const tempMax = dia.temperatura?.maxima || 20;
        const tempMin = dia.temperatura?.minima || 10;

        // Get sky state - prefer numeric code over description
        let estadoCielo = 'Despejado';
        let estadoCieloCode = null;

        if (dia.estadoCielo && dia.estadoCielo.length > 0) {
            estadoCieloCode = dia.estadoCielo[0].value; // Numeric code (e.g., "12", "15", etc.)
            estadoCielo = dia.estadoCielo[0].descripcion; // Text description
        }

        const probPrecip = dia.probPrecipitacion && dia.probPrecipitacion.length > 0
            ? dia.probPrecipitacion[0].value
            : 0;

        const viento = dia.viento && dia.viento.length > 0
            ? dia.viento[0].velocidad
            : 10;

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
            condition: estadoCielo,
            // Prefer numeric code for more accurate icon mapping
            icon: getConditionIcon(estadoCieloCode || estadoCielo),
            pop: probPrecip,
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
    if (!aemetData || !aemetData.prediccion || !aemetData.prediccion.dia) {
        return [];
    }

    const hourlyForecast = [];
    const dias = aemetData.prediccion.dia;

    // Process approx first 48h
    dias.slice(0, 2).forEach((dia) => {
        const fechaDia = dia.fecha;

        dia.estadoCielo.forEach((estado) => {
            const hora = estado.periodo; // "01", "02" ...
            if (!hora) return;

            const tempObj = dia.temperatura.find(t => t.periodo === hora);
            const temp = tempObj ? parseInt(tempObj.value) : null;

            const precipObj = dia.precipitacion.find(p => p.periodo === hora);
            const precip = precipObj ? parseFloat(precipObj.value) : 0;

            const vientoObj = dia.vientoAndRachaMax.find(v => v.periodo === hora);
            const vientoVel = vientoObj ? parseInt(vientoObj.velocidad[0]) : 0;
            const vientoDir = vientoObj ? vientoObj.direccion[0] : '';

            if (temp !== null) {
                hourlyForecast.push({
                    fullDate: `${fechaDia}T${hora}:00:00`,
                    time: `${hora}:00`,
                    temp: temp,
                    condition: estado.descripcion,
                    icon: getConditionIcon(estado.value || estado.descripcion),
                    rain: precip,
                    wind: vientoVel,
                    windDir: vientoDir
                });
            }
        });
    });

    // Filter past hours if today
    const now = new Date();
    const currentHour = now.getHours();
    const todayDate = now.toISOString().slice(0, 10);

    return hourlyForecast.filter(h => {
        const forecastDate = h.fullDate.slice(0, 10);
        const forecastHour = parseInt(h.time.split(':')[0]);

        if (forecastDate === todayDate) {
            return forecastHour >= currentHour;
        }
        return true;
    });
};
