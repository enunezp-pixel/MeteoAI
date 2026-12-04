import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import AiPage from './AiPage';
import i18n from '../i18n';

describe('AiPage voice input', () => {
    beforeEach(async () => {
        Element.prototype.scrollIntoView = vi.fn();
        await i18n.changeLanguage('es');
    });

    afterEach(() => {
        delete window.SpeechRecognition;
        delete window.webkitSpeechRecognition;
        vi.restoreAllMocks();
    });

    it('does not render microphone button when SpeechRecognition is unsupported', () => {
        render(<AiPage />);
        expect(screen.queryByRole('button', { name: /micrófono|microphone/i })).toBeNull();
    });

    it('captures voice transcript into input and handles permission errors', () => {
        let instance;
        class MockSpeechRecognition {
            constructor() {
                this.lang = '';
                this.interimResults = false;
                this.continuous = false;
                this.start = vi.fn();
                this.stop = vi.fn();
                this.abort = vi.fn();
                instance = this;
            }
        }
        window.webkitSpeechRecognition = MockSpeechRecognition;

        render(<AiPage />);

        const micBtn = screen.getByRole('button', { name: /hablar por micrófono/i });
        fireEvent.click(micBtn);

        expect(instance.start).toHaveBeenCalledTimes(1);
        expect(instance.lang).toBe('es-ES');
        expect(micBtn.getAttribute('aria-pressed')).toBe('true');

        act(() => {
            instance.onresult({
                results: [[{ transcript: 'qué temperatura hace hoy' }]]
            });
        });

        const input = screen.getByRole('textbox');
        expect(input.value).toBe('qué temperatura hace hoy');

        act(() => {
            instance.onerror({ error: 'not-allowed' });
            instance.onend();
        });

        expect(screen.getByText(/HTTPS/i)).toBeTruthy();
        expect(micBtn.getAttribute('aria-pressed')).toBe('false');
    });
});
