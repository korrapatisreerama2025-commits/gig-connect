import React, { useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';

export const VoiceSearchButton: React.FC<{ onResult: (text: string) => void }> = ({ onResult }) => {
  const { lang, t } = useI18n();
  const [listening, setListening] = useState(false);

  const handleVoice = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert(
        'Voice recognition is not supported in this browser. You can type your search directly, or configure a server speech adapter in production.'
      );
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang =
      lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : lang === 'ta' ? 'ta-IN' : lang === 'kn' ? 'kn-IN' : lang === 'ml' ? 'ml-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript || '';
      if (transcript) onResult(transcript);
    };
    recognition.start();
  };

  return (
    <button
      type="button"
      onClick={handleVoice}
      title={t('voice_search')}
      aria-label={t('voice_search')}
      className={`inline-flex items-center justify-center rounded-lg border p-2 transition-colors ${
        listening
          ? 'border-red-300 bg-red-50 text-red-600'
          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#14532D]'
      }`}
    >
      {listening ? <MicOff className="h-4 w-4 animate-pulse" /> : <Mic className="h-4 w-4" />}
    </button>
  );
};
