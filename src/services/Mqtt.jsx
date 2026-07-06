// mqtt.jsx - Versión corregida para React 18
import React, { createContext, useContext, useState, useEffect } from 'react';
import mqtt from 'mqtt';

// Creamos el contexto con valor por defecto
const MqttContext = createContext();

export const MqttProvider = ({ children }) => {
    const [mqttData, setMqttData] = useState(null);
    const [status, setStatus] = useState('disconnected'); // 'connecting', 'connected', 'disconnected', 'error'
    const [lastMessageTime, setLastMessageTime] = useState(null);

    useEffect(() => {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const defaultPort = protocol === 'wss:' ? '8001' : '8000';
        const MQTT_URL = import.meta.env.VITE_MQTT_URL || `${protocol}//${window.location.hostname}:${defaultPort}/mqtt`;
        const TOPIC = 'estacion/meteo/actual';

        console.log(`Connecting to MQTT Broker: ${MQTT_URL}`);
        setStatus('connecting');

        const client = mqtt.connect(MQTT_URL, {
            clean: true,
            connectTimeout: 4000,
            reconnectPeriod: 3000,
        });

        client.on('connect', () => {
            console.log('✅ MQTT Connected');
            setStatus('connected');
            client.subscribe(TOPIC, (err) => {
                if (err) {
                    console.error('❌ MQTT Subscribe Error:', err);
                } else {
                    console.log(`📡 Subscribed to ${TOPIC}`);
                }
            });
        });

        client.on('message', (topic, message) => {
            if (topic === TOPIC) {
                try {
                    const payload = JSON.parse(message.toString());
                    // The backend sends { type: 'live', data: { ... } } via WS, 
                    // BUT meteo.py publish_live sends:
                    // 1. topic_live: { type: 'live', data: flat_data } (line 543)
                    // So we expect structure: { type: 'live', data: { ... } }

                    if (payload.type === 'live' && payload.data) {
                        setMqttData(payload.data);
                        setLastMessageTime(new Date());
                    } else {
                        // Fallback if raw data is sent
                        setMqttData(payload);
                        setLastMessageTime(new Date());
                    }
                } catch (e) {
                    console.error('❌ MQTT Parse Error:', e);
                }
            }
        });

        client.on('close', () => {
            console.log('⚠️ MQTT Disconnected');
            setStatus('disconnected');
        });

        client.on('error', (err) => {
            console.error('❌ MQTT Error:', err);
            setStatus('error');
        });

        return () => {
            if (client.connected) {
                client.end();
            }
        };
    }, []);

    return (
        <MqttContext.Provider value={{
            mqttData,
            setMqttData,
            isConnected: status === 'connected',
            status,
            lastMessageTime
        }}>
            {children}
        </MqttContext.Provider>
    );
};

// Hook para acceder al contexto - CON MEJOR MANEJO DE ERRORES
export const useMqttData = () => {
    const context = useContext(MqttContext);

    if (context === undefined) {
        throw new Error(
            'useMqttData debe ser usado dentro de un componente envuelto por <MqttProvider>'
        );
    }

    return context;
};
