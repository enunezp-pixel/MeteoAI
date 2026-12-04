import { describe, it, expect, vi, beforeEach } from 'vitest';
import { processHourlyAEMETData, processDailyAEMETData, fetchAemetForecast } from './aemetUtils';

describe('aemetUtils', () => {
    describe('processHourlyAEMETData', () => {
        it('debe devolver un array vacío si los datos son inválidos o faltan campos', () => {
            expect(processHourlyAEMETData(null)).toEqual([]);
            expect(processHourlyAEMETData({})).toEqual([]);
            expect(processHourlyAEMETData({ prediccion: {} })).toEqual([]);
        });

        it('debe procesar correctamente las horas y no crashear con objetos de racha en vientoAndRachaMax', () => {
            const mockAemetData = {
                prediccion: {
                    dia: [
                        {
                            fecha: '2099-01-01T00:00:00',
                            estadoCielo: [
                                { periodo: '08', value: '11', descripcion: 'Despejado' },
                                { periodo: '09', value: '12', descripcion: 'Poco nuboso' }
                            ],
                            temperatura: [
                                { periodo: '08', value: '14' },
                                { periodo: '09', value: '16' }
                            ],
                            precipitacion: [
                                { periodo: '08', value: '0' },
                                { periodo: '09', value: '0.5' }
                            ],
                            vientoAndRachaMax: [
                                // Objeto de racha sin velocidad ni direccion
                                { periodo: '08', value: '25' },
                                // Objeto de viento normal
                                { periodo: '08', direccion: ['N'], velocidad: ['10'] },
                                // Objeto con solo velocidad
                                { periodo: '09', direccion: ['NO'], velocidad: ['15'] },
                                { periodo: '09', value: '30' }
                            ]
                        }
                    ]
                }
            };

            const result = processHourlyAEMETData(mockAemetData);
            expect(Array.isArray(result)).toBe(true);
            expect(result.length).toBe(2);

            expect(result[0].time).toBe('08:00');
            expect(result[0].temp).toBe(14);
            expect(result[0].wind).toBe(10);
            expect(result[0].windDir).toBe('N');

            expect(result[1].time).toBe('09:00');
            expect(result[1].temp).toBe(16);
            expect(result[1].wind).toBe(15);
            expect(result[1].rain).toBe(0.5);
        });
    });

    describe('processDailyAEMETData', () => {
        it('debe devolver null si los datos están incompletos', () => {
            expect(processDailyAEMETData(null)).toBeNull();
            expect(processDailyAEMETData({})).toBeNull();
        });

        it('debe estructurar los datos diarios correctamente', () => {
            const mockDailyData = {
                nombre: 'A Coruña',
                provincia: 'A Coruña',
                prediccion: {
                    dia: [
                        {
                            fecha: '2099-01-01T00:00:00',
                            temperatura: { maxima: 20, minima: 12 },
                            estadoCielo: [{ periodo: '00-24', value: '11', descripcion: 'Despejado' }],
                            probPrecipitacion: [{ periodo: '00-24', value: '10' }],
                            viento: [{ periodo: '00-24', velocidad: '15' }],
                            humedadRelativa: { maxima: 75 },
                            precipitacion: { value: 0 }
                        }
                    ]
                }
            };

            const result = processDailyAEMETData(mockDailyData);
            expect(result).not.toBeNull();
            expect(result.location).toBe('A Coruña, A Coruña');
            expect(result.daily.length).toBe(1);
            expect(result.daily[0].high).toBe(20);
            expect(result.daily[0].low).toBe(12);
        });
    });
});
