import React, { useEffect, useState } from 'react';
import SunCalc from 'suncalc';
import { useTranslation } from 'react-i18next';
import { useMqttData } from '../services/Mqtt';

export default function SolyLuna({ current, config }) {
    const { t } = useTranslation();

    const [sunData, setSunData] = useState({ timePercent: 10 });
    const [moonData, setMoonData] = useState({ phase: 0, illumination: 0 });
    const [isNighttime, setIsNighttime] = useState(false);
    const [futureSeason, setFutureSeason] = useState({ name: '', date: '' });
    const [futureMoon, setFutureMoon] = useState({ newMoon: '', fullMoon: '' });
    const [showModal, setShowModal] = useState(false);
    const [daylightDifference, setDaylightDifference] = useState({ text: '', isLonger: true });

    // Helper function moved inside to use t()
    const getMoonPhaseInfo = (phase) => {
        if (phase < 0.0625 || phase >= 0.9375) {
            return { icon: '🌑', name: t('solyluna.newMoon') };
        } else if (phase < 0.1875) {
            return { icon: '🌒', name: t('solyluna.waxingCrescent') };
        } else if (phase < 0.3125) {
            return { icon: '🌓', name: t('solyluna.firstQuarter') };
        } else if (phase < 0.4375) {
            return { icon: '🌔', name: t('solyluna.waxingGibbous') };
        } else if (phase < 0.5625) {
            return { icon: '🌕', name: t('solyluna.fullMoon') };
        } else if (phase < 0.6875) {
            return { icon: '🌖', name: t('solyluna.waningGibbous') };
        } else if (phase < 0.8125) {
            return { icon: '🌗', name: t('solyluna.lastQuarter') };
        } else {
            return { icon: '🌘', name: t('solyluna.waningCrescent') };
        }
    };

    useEffect(() => {
        const initializeSunWidget = async () => {
            try {
                const lat = current?.station?.latitude || config?.latitude || 42.8002;
                const lng = current?.station?.longitude || config?.longitude || -8.63527;
                const date = new Date();
                const times = SunCalc.getTimes(date, lat, lng);
                const sunriseMs = times.sunrise.getTime();
                const sunsetMs = times.sunset.getTime();
                const dayDurationMs = sunsetMs - sunriseMs;
                const nowMs = date.getTime();
                let timePercent = 0;
                const isNight = nowMs < sunriseMs || nowMs > sunsetMs;
                setIsNighttime(isNight);
                if (nowMs < sunriseMs) {
                    timePercent = 0;
                } else if (nowMs > sunsetMs) {
                    timePercent = 100;
                } else {
                    timePercent = ((nowMs - sunriseMs) / dayDurationMs) * 100;
                }
                const dayDurationSeconds = dayDurationMs / 1000;
                const hours = Math.floor(dayDurationSeconds / 3600);
                const minutes = Math.floor((dayDurationSeconds % 3600) / 60);
                const dayLength = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

                // Calculate yesterday's day duration
                const yesterday = new Date(date);
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayTimes = SunCalc.getTimes(yesterday, lat, lng);
                const yesterdaySunriseMs = yesterdayTimes.sunrise.getTime();
                const yesterdaySunsetMs = yesterdayTimes.sunset.getTime();
                const yesterdayDurationMs = yesterdaySunsetMs - yesterdaySunriseMs;

                // Calculate difference in seconds
                const diffMs = dayDurationMs - yesterdayDurationMs;
                const diffSeconds = Math.abs(diffMs / 1000);
                const diffMinutes = Math.floor(diffSeconds / 60);
                const diffSecondsRemainder = Math.floor(diffSeconds % 60);
                const isLonger = diffMs > 0;

                // Using i18n for the difference text
                // We assume translation keys accept a 'count' for pluralization if needed, 
                // but here we construct it manually to match previous logic or use existing keys.
                // Simplified construction:
                const minText = `${diffMinutes} ${t('solyluna.minutes', { count: diffMinutes })}`;
                const secText = `${diffSecondsRemainder} ${t('solyluna.seconds', { count: diffSecondsRemainder })}`;
                const compText = isLonger ? t('solyluna.moreThanYesterday') : t('solyluna.lessThanYesterday');
                const diffText = `${minText} ${secText} ${compText}`;

                setDaylightDifference({ text: diffText, isLonger });

                const moonIllumination = SunCalc.getMoonIllumination(date);
                const moonTimes = SunCalc.getMoonTimes(date, lat, lng);
                setSunData({
                    timePercent,
                    sunrise: times.sunrise.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false }),
                    sunset: times.sunset.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false }),
                    dayLength,
                });
                setMoonData({
                    phase: moonIllumination.phase,
                    illumination: (moonIllumination.fraction * 100).toFixed(0),
                    moonrise: moonTimes.rise ? moonTimes.rise.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false }) : '--:--',
                    moonset: moonTimes.set ? moonTimes.set.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false }) : '--:--',
                });
                if (!isNight) updateSunPosition(timePercent);
                computeFutureEvents(date);
            } catch (error) {
                console.error('Error inicializando widget solar:', error);
            }
        };

        const calculateArcHeight = (timePercent) => {
            const x = (timePercent / 100) * 400;
            const centerX = 200;
            const maxHeight = 10;
            const a = 0.00225;
            const viewBoxY = a * Math.pow(x - centerX, 2) + maxHeight;
            const screenPercent = ((100 - viewBoxY) / 100) * 100;
            return Math.max(0, Math.min(100, screenPercent));
        };

        const updateSunPosition = (timePercent) => {
            const sunElement = document.getElementById('sunElement');
            const sunLine = document.getElementById('sunLine');
            if (!sunElement || !sunLine) return;
            const xPercent = timePercent;
            const yPercent = calculateArcHeight(timePercent);
            const correccion = yPercent - 15;
            sunElement.style.left = `${xPercent}%`;
            sunElement.style.bottom = `${correccion}%`;
            sunLine.style.left = `${xPercent}%`;
            sunLine.style.height = `${correccion}%`;
        };

        const getNextStaticEvent = (now, events) => {
            const year = now.getFullYear();
            for (let ev of events) {
                const evDate = new Date(year, ev.month - 1, ev.day);
                if (evDate > now) return evDate;
            }
            const ev = events[0];
            return new Date(year + 1, ev.month - 1, ev.day);
        };

        const computeFutureEvents = (now) => {
            const solsticesEquinoxes = [
                { name: t('seasons.springEquinox'), month: 3, day: 20 },
                { name: t('seasons.summerSolstice'), month: 6, day: 21 },
                { name: t('seasons.autumnEquinox'), month: 9, day: 22 },
                { name: t('seasons.winterSolstice'), month: 12, day: 21 },
            ];
            const nextSeasonDate = getNextStaticEvent(now, solsticesEquinoxes);
            const seasonObj = solsticesEquinoxes.find(e => e.month === nextSeasonDate.getMonth() + 1 && e.day === nextSeasonDate.getDate());
            setFutureSeason({ name: seasonObj?.name || '', date: nextSeasonDate.toLocaleDateString('es-ES') });
            const findNextMoonPhase = (targetPhase) => {
                const maxDays = 30;
                for (let i = 1; i <= maxDays; i++) {
                    const d = new Date(now);
                    d.setDate(d.getDate() + i);
                    const illum = SunCalc.getMoonIllumination(d);
                    if (Math.abs(illum.phase - targetPhase) < 0.03) return d;
                }
                return null;
            };
            const nextNewMoon = findNextMoonPhase(0);
            const nextFullMoon = findNextMoonPhase(0.5);
            setFutureMoon({
                newMoon: nextNewMoon?.toLocaleDateString('es-ES') || '--',
                fullMoon: nextFullMoon?.toLocaleDateString('es-ES') || '--',
            });
        };

        initializeSunWidget();
        const interval = setInterval(initializeSunWidget, 60000);
        return () => clearInterval(interval);
    }, [current, config, t]); // Added config as dependency

    // REAL-TIME MQTT UPDATES for Radiation and UV
    const { mqttData } = useMqttData();
    const [liveData, setLiveData] = useState({
        radiation: current?.radiacion,
        uv: current?.UV
    });

    useEffect(() => {
        if (mqttData) {
            setLiveData(prev => ({
                radiation: mqttData['radiation_Wpm2'] !== undefined ? parseFloat(mqttData['radiation_Wpm2']) : prev.radiation,
                uv: mqttData['uv'] !== undefined ? parseFloat(mqttData['uv']) : (mqttData['UV'] !== undefined ? parseFloat(mqttData['UV']) : prev.uv)
            }));
        }
    }, [mqttData]);

    // Initial sync with props if they change
    useEffect(() => {
        if (current) {
            setLiveData({
                radiation: current.radiacion,
                uv: current.UV
            });
        }
    }, [current]);

    const radiation = liveData.radiation;
    const uv = liveData.uv;

    const moonPhaseInfo = getMoonPhaseInfo(moonData.phase);

    const Modal = () => (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
            <div className="bg-gray-900 text-white rounded-lg p-6 w-11/12 max-w-2xl" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">{t('solyluna.modalTitle')}</h2>
                    <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">✕</button>
                </div>
                <table className="w-full table-auto border-collapse">
                    <thead>
                        <tr className="border-b border-gray-700">
                            <th className="px-2 py-1 text-left">{t('solyluna.sun')}</th>
                            <th className="px-2 py-1 text-left">{t('solyluna.moon')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="border-b border-gray-800">
                            <td className="px-2 py-1">{t('solyluna.sunrise')}: {sunData.sunrise}</td>
                            <td className="px-2 py-1">{t('solyluna.moonrise')}: {moonData.moonrise}</td>
                        </tr>
                        <tr className="border-b border-gray-800">
                            <td className="px-2 py-1">{t('solyluna.sunset')}: {sunData.sunset}</td>
                            <td className="px-2 py-1">{t('solyluna.moonset')}: {moonData.moonset}</td>
                        </tr>
                        <tr className="border-b border-gray-800">
                            <td className="px-2 py-1">{t('solyluna.duration')}: {sunData.dayLength}</td>
                            <td className="px-2 py-1">{t('solyluna.illumination')}: {moonData.illumination}%</td>
                        </tr>
                        <tr className="border-b border-gray-800">
                            <td className="px-2 py-1" colSpan="2">
                                <span className={daylightDifference.isLonger ? 'text-green-400' : 'text-red-400'}>
                                    {daylightDifference.text}
                                </span>
                            </td>
                        </tr>
                        <tr className="border-b border-gray-800">
                            <td className="px-2 py-1">{futureSeason.name}: {futureSeason.date}</td>
                            <td className="px-2 py-1">{t('solyluna.nextNewMoon')}: {futureMoon.newMoon}</td>
                        </tr>
                        <tr className="border-b border-gray-800">
                            <td className="px-2 py-1"></td>
                            <td className="px-2 py-1">{t('solyluna.nextFullMoon')}: {futureMoon.fullMoon}</td>
                        </tr>
                        <tr>
                            <td className="px-2 py-1">{t('solyluna.phase')}: {moonPhaseInfo.name} {moonPhaseInfo.icon}</td>
                            <td className="px-2 py-1"></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    );

    if (isNighttime) {
        return (
            <div className="relative w-full h-64 bg-gradient-to-b from-indigo-900 via-purple-900 to-indigo-950 rounded-xl overflow-hidden shadow-inner p-4">
                <div className="flex flex-col items-center justify-center h-full">
                    <div className="text-8xl mb-4 animate-pulse">{moonPhaseInfo.icon}</div>
                    <div className="text-xl font-bold text-white mb-2">{moonPhaseInfo.name}</div>
                    <div className="text-sm text-white/70">{t('solyluna.illumination')}: {moonData.illumination}%</div>
                </div>
                <div className="absolute bottom-3 left-0 right-0 flex justify-between px-4 z-20">
                    <div className="text-center px-3 py-1.5 bg-black/40 rounded-lg backdrop-blur-sm border border-white/20 min-w-[80px]">
                        <div className="text-xs font-medium text-white/90">{moonData.moonrise}</div>
                        <div className="text-[10px] text-white/60 uppercase tracking-wider">{t('solyluna.moonrise')}</div>
                    </div>
                    <div className="text-center px-3 py-1.5 bg-black/40 rounded-lg backdrop-blur-sm border border-white/20 min-w-[80px]">
                        <div className="text-xs font-medium text-white/90">{moonData.moonset}</div>
                        <div className="text-[10px] text-white/60 uppercase tracking-wider">{t('solyluna.moonset')}</div>
                    </div>
                </div>
                <a href="#" onClick={(e) => { e.preventDefault(); setShowModal(true); }} className="absolute top-1 left-1/2 -translate-x-1/2 text-sm font-bold">
                    {t('solyluna.moreDetails')}
                </a>
                {showModal && <Modal />}
            </div>
        );
    }

    return (
        <div className="relative w-full h-64 bg-black/20 rounded-xl overflow-hidden shadow-inner p-4 bg-blue-500 ">
            <div className="absolute top-3 left-3 z-40 bg-black/40 backdrop-blur-sm rounded-lg px-2.5 py-1.5 border border-white/20 flex flex-col items-start min-w-[70px]">
                <span className="text-[10px] text-white/70 uppercase tracking-wider font-semibold">{t('solyluna.radiation')}</span>
                <span className="text-sm font-bold text-white flex items-center gap-1">
                    <span className="text-yellow-400">⚡</span>
                    {radiation !== undefined ? Math.round(radiation) : '--'}
                    <span className="text-[10px] text-white/60 font-normal">W/m²</span>
                </span>
            </div>
            <div className="absolute top-3 right-3 z-40 bg-black/40 backdrop-blur-sm rounded-lg px-2.5 py-1.5 border border-white/20 flex flex-col items-end min-w-[60px]">
                <span className="text-[10px] text-white/70 uppercase tracking-wider font-semibold">{t('solyluna.uv')}</span>
                <span className="text-sm font-bold text-white flex items-center gap-1">
                    <span className={`text-lg ${uv === undefined || uv === null ? '' :
                        uv < 3 ? 'text-green-400' :
                            uv < 6 ? 'text-yellow-400' :
                                uv < 8 ? 'text-orange-400' :
                                    uv < 11 ? 'text-red-400' :
                                        'text-purple-400'
                        }`}>☀</span>
                    {uv !== undefined && uv !== null ? uv.toFixed(1) : '--'}
                </span>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-white/80 to-transparent z-10"></div>
            <svg className="absolute bottom-0 left-0 w-full h-[75%] z-0" viewBox="0 0 300 300" preserveAspectRatio="none">
                <path d="M6,300 Q150,-280 300,300" fill="none" stroke="rgba(255,165,0,0.6)" strokeWidth="3" strokeLinecap="round" />
                <path d="M0,300 Q150,10 300,300 L400,300 L0,300 Z" fill="rgba(255,165,0,0.15)" />
            </svg>
            <div id="sunElement" className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 z-30 transition-all duration-[1500ms] ease-[cubic-bezier(0.4,0,0.2,1)] cursor-pointer group">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-radial-gradient from-yellow-400 to-transparent opacity-80 z-10 group-hover:scale-110 transition-transform"></div>
                <div className="relative z-20 text-4xl leading-none select-none">☀️</div>
            </div>
            <div id="sunLine" className="absolute bottom-0 left-1/2 w-0.5 bg-gradient-to-t from-transparent via-white/60 to-transparent z-20 -translate-x-1/2 transition-all duration-[1500ms]"></div>
            <div className="absolute bottom-3 left-0 right-0 flex justify-between px-4 z-20">
                <div className="text-center px-3 py-1.5 bg-black/40 rounded-lg backdrop-blur-sm border border-white/20 min-w-[80px]">
                    <div className="text-xs font-medium text-white/90">{sunData.sunrise}</div>
                    <div className="text-[10px] text-white/60 uppercase tracking-wider">{t('solyluna.sunrise')}</div>
                </div>
                <div className="absolute left-1/2 -translate-x-1/2 bottom-0 text-center px-3 py-1.5 bg-black/40 rounded-lg backdrop-blur-sm border border-white/20 min-w-[80px]">
                    <div className="text-xs font-medium text-white/90">{sunData.dayLength}</div>
                    <div className="text-[10px] text-white/60 uppercase tracking-wider">{t('solyluna.duration')}</div>
                </div>
                <div className="text-center px-3 py-1.5 bg-black/40 rounded-lg backdrop-blur-sm border border-white/20 min-w-[80px]">
                    <div className="text-xs font-medium text-white/90">{sunData.sunset}</div>
                    <div className="text-[10px] text-white/60 uppercase tracking-wider">{t('solyluna.sunset')}</div>
                </div>
            </div>
            <a href="#" onClick={(e) => { e.preventDefault(); setShowModal(true); }}
                className="absolute top-4 left-1/2 -translate-x-1/2 text-sm font-bold text-white">
                {t('solyluna.moreDetails')}
            </a>
            {showModal && <Modal />}
        </div>
    );
}
