import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, AlertTriangle, Code, Mic, MicOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const SPEECH_LANG_MAP = {
    es: 'es-ES',
    en: 'en-US',
    gl: 'gl-ES',
    pt: 'pt-PT',
    it: 'it-IT',
};

const getSpeechRecognitionCtor = () =>
    typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition || null
        : null;

export default function AiPage() {
    const { t, i18n } = useTranslation();
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [voiceError, setVoiceError] = useState(null);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);
    const recognitionRef = useRef(null);
    const baseInputRef = useRef('');
    const manualStopRef = useRef(false);

    const isSpeechSupported = Boolean(getSpeechRecognitionCtor());

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        return () => {
            if (recognitionRef.current) {
                manualStopRef.current = true;
                recognitionRef.current.abort();
            }
        };
    }, []);

    const stopListening = () => {
        if (recognitionRef.current) {
            manualStopRef.current = true;
            recognitionRef.current.stop();
        }
        setIsListening(false);
    };

    const toggleListening = () => {
        if (loading) return;

        if (isListening) {
            stopListening();
            return;
        }

        const SpeechRecognition = getSpeechRecognitionCtor();
        if (!SpeechRecognition) return;

        setVoiceError(null);
        baseInputRef.current = input.trim();
        manualStopRef.current = false;

        try {
            const recognition = new SpeechRecognition();
            const langCode = (i18n.resolvedLanguage || i18n.language || 'es').split('-')[0];
            recognition.lang = SPEECH_LANG_MAP[langCode] || 'es-ES';
            recognition.interimResults = true;
            recognition.continuous = false;

            recognition.onresult = (event) => {
                const cleanTranscript = Array.from(event.results)
                    .map(result => result[0]?.transcript?.trim() || '')
                    .filter(Boolean)
                    .join(' ');
                const base = baseInputRef.current;
                setInput(base ? `${base} ${cleanTranscript}`.trim() : cleanTranscript);
            };

            recognition.onerror = (event) => {
                if (event.error === 'aborted' && manualStopRef.current) {
                    return;
                }
                if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                    setVoiceError(t('aiPage.voicePermissionDenied'));
                } else if (event.error === 'no-speech') {
                    setVoiceError(t('aiPage.voiceNoSpeech'));
                } else {
                    setVoiceError(t('aiPage.voiceError'));
                }
                setIsListening(false);
            };

            recognition.onend = () => {
                recognitionRef.current = null;
                setIsListening(false);
                inputRef.current?.focus();
            };

            recognitionRef.current = recognition;
            recognition.start();
            setIsListening(true);
        } catch {
            setVoiceError(t('aiPage.voiceError'));
            setIsListening(false);
        }
    };

    const sendMessage = async () => {
        if (!input.trim() || loading) return;

        if (isListening) {
            stopListening();
        }
        setVoiceError(null);

        const question = input;
        const userMessage = { role: 'user', content: question };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setLoading(true);

        try {
            const baseURL = import.meta.env.VITE_API_URL || window.location.origin;
            const apiPath = '/api/ai';
            const url = baseURL.endsWith('/') ? `${baseURL}${apiPath.substring(1)}` : `${baseURL}${apiPath}`;

            console.log('Fetching AI from:', url);
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    question,
                    history: messages.map(msg => ({ role: msg.role, content: msg.content }))
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || t('aiPage.errorInResponse'));
            }

            const data = await response.json();

            const assistantMessage = {
                role: 'assistant',
                content: data.answer,
                sql: data.sql,
                data: data.results
            };

            setMessages(prev => [...prev, assistantMessage]);
        } catch (error) {
            console.error('Error:', error);
            const errorMessage = {
                role: 'error',
                content: `Error: ${error.message}. Asegúrate de que el servidor está respondiendo correctamente.`
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const suggestions = t('aiPage.suggestions', { returnObjects: true }) || [];

    return (
        <div className="flex flex-col h-[calc(100vh-200px)] max-w-5xl mx-auto">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 flex flex-col h-full">
                {/* Header */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <Bot className="text-blue-500" size={28} />
                        {t('aiPage.title')}
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {t('aiPage.description')}
                    </p>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {messages.length === 0 && (
                        <div className="text-center py-12">
                            <Bot className="mx-auto text-gray-300 dark:text-gray-600 mb-4" size={64} />
                            <p className="text-gray-500 dark:text-gray-400 mb-6">
                                {t('aiPage.greeting')}
                            </p>
                            <div className="flex flex-wrap gap-2 justify-center max-w-2xl mx-auto">
                                {Array.isArray(suggestions) && suggestions.map((suggestion, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => setInput(suggestion)}
                                        className="text-sm px-4 py-2 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-full text-blue-600 dark:text-blue-400 transition-colors"
                                    >
                                        {suggestion}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {messages.map((message, idx) => (
                        <div
                            key={idx}
                            className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                            {message.role !== 'user' && (
                                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${message.role === 'error' ? 'bg-red-100 dark:bg-red-900/20' : 'bg-blue-100 dark:bg-blue-900/20'
                                    }`}>
                                    {message.role === 'error' ? (
                                        <AlertTriangle className="text-red-500" size={18} />
                                    ) : (
                                        <Bot className="text-blue-500" size={18} />
                                    )}
                                </div>
                            )}

                            <div className={`max-w-[70%] ${message.role === 'user' ? 'order-first' : ''}`}>
                                <div className={`rounded-2xl px-4 py-3 ${message.role === 'user'
                                    ? 'bg-blue-500 text-white'
                                    : message.role === 'error'
                                        ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
                                        : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                                    }`}>
                                    <p className="whitespace-pre-wrap">{message.content}</p>
                                </div>

                                {/* Show SQL and data for assistant messages */}
                                {message.role === 'assistant' && message.sql && (
                                    <div className="mt-2 space-y-2">
                                        <details className="text-xs">
                                            <summary className="cursor-pointer text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 flex items-center gap-1">
                                                <Code size={14} />
                                                {t('aiPage.viewSql')}
                                            </summary>
                                            <pre className="mt-2 p-3 bg-gray-900 text-green-400 rounded-lg overflow-x-auto text-xs font-mono">
                                                {message.sql}
                                            </pre>
                                        </details>

                                        {message.data && message.data.length > 0 && (
                                            <details className="text-xs">
                                                <summary className="cursor-pointer text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300">
                                                    {t('aiPage.viewData', { count: message.data.length })}
                                                </summary>
                                                <div className="mt-2 overflow-x-auto">
                                                    <table className="min-w-full text-xs border border-gray-200 dark:border-gray-700 rounded">
                                                        <thead className="bg-gray-50 dark:bg-gray-800">
                                                            <tr>
                                                                {Object.keys(message.data[0]).map(key => (
                                                                    <th key={key} className="px-3 py-2 text-left text-gray-600 dark:text-gray-400">
                                                                        {key}
                                                                    </th>
                                                                ))}
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {message.data.map((row, i) => (
                                                                <tr key={i} className="border-t border-gray-200 dark:border-gray-700">
                                                                    {Object.values(row).map((val, j) => (
                                                                        <td key={j} className="px-3 py-2 text-gray-700 dark:text-gray-300">
                                                                            {val === null ? <span className="text-gray-400 italic">null</span> : String(val)}
                                                                        </td>
                                                                    ))}
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </details>
                                        )}
                                    </div>
                                )}
                            </div>

                            {message.role === 'user' && (
                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
                                    <User className="text-white" size={18} />
                                </div>
                            )}
                        </div>
                    ))}

                    {loading && (
                        <div className="flex gap-3 justify-start">
                            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                                <Bot className="text-blue-500" size={18} />
                            </div>
                            <div className="bg-gray-100 dark:bg-gray-700 rounded-2xl px-4 py-3">
                                <Loader2 className="animate-spin text-gray-500" size={20} />
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                    {voiceError && (
                        <p className="text-xs text-red-500 dark:text-red-400 mb-2 flex items-center gap-1">
                            <AlertTriangle size={14} />
                            {voiceError}
                        </p>
                    )}
                    <div className="flex gap-2">
                        <input
                            ref={inputRef}
                            type="text"
                            value={input}
                            onChange={(e) => {
                                setInput(e.target.value);
                                if (voiceError) setVoiceError(null);
                            }}
                            onKeyPress={handleKeyPress}
                            placeholder={isListening ? t('aiPage.listening') : t('aiPage.placeholder')}
                            disabled={loading}
                            className="flex-1 px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800 dark:text-gray-200 disabled:opacity-50"
                        />
                        {isSpeechSupported && (
                            <button
                                type="button"
                                onClick={toggleListening}
                                disabled={loading}
                                title={isListening ? t('aiPage.voiceStop') : t('aiPage.voiceStart')}
                                aria-label={isListening ? t('aiPage.voiceStop') : t('aiPage.voiceStart')}
                                aria-pressed={isListening}
                                className={`px-4 py-3 rounded-xl transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed ${
                                    isListening
                                        ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse'
                                        : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200'
                                }`}
                            >
                                {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={sendMessage}
                            disabled={loading || !input.trim()}
                            className="px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl transition-colors flex items-center gap-2 font-medium"
                        >
                            <Send size={18} />
                            {t('aiPage.send')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
