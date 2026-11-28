import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Loader2, CheckCircle2, AlertCircle, XCircle } from 'lucide-react';
import { AudioRecorder } from '../services/audioRecorder';
import { apiService } from '../services/api';
import { MicrophoneState } from '../types';

interface MicrophoneButtonProps {
  onTranscript: (transcript: string) => void;
  disabled?: boolean;
}

export const MicrophoneButton: React.FC<MicrophoneButtonProps> = ({
  onTranscript,
  disabled = false,
}) => {
  const [state, setState] = useState<MicrophoneState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);

  const recorderRef = useRef<AudioRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recorderRef.current) {
        recorderRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      setErrorMessage(null);
      setState('permission_required');

      const recorder = new AudioRecorder();
      recorderRef.current = recorder;

      recorder.setOnAudioLevel((level) => {
        setAudioLevel(level);
      });

      await recorder.start();

      setState('recording');
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Microphone error:', err);
      setState('error');
      setErrorMessage(
        err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
          ? 'Microphone permission was denied. Please allow microphone access in your browser settings.'
          : 'Could not access microphone: ' + (err.message || 'Unknown error')
      );
    }
  };

  const stopRecording = async () => {
    if (!recorderRef.current || state !== 'recording') return;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      setState('processing');
      const audioBlob = await recorderRef.current.stop();
      recorderRef.current = null;

      // Send to local SraVaani transcription endpoint
      const result = await apiService.transcribeVoice(audioBlob);

      if (result.success && result.transcript) {
        onTranscript(result.transcript);
        setState('ready');
        setTimeout(() => setState('idle'), 3000);
      } else {
        setState('error');
        setErrorMessage(result.message || 'No speech recognized. Please try speaking closer to the microphone.');
      }
    } catch (err: any) {
      console.error('Transcription error:', err);
      setState('error');
      setErrorMessage(err.message || 'Failed to connect to local transcription service.');
    }
  };

  const cancelRecording = async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current) {
      try {
        await recorderRef.current.stop();
      } catch {}
      recorderRef.current = null;
    }
    setState('idle');
    setErrorMessage(null);
  };

  return (
    <div className="flex flex-col space-y-2">
      <div className="flex items-center space-x-2">
        {state === 'idle' && (
          <button
            type="button"
            disabled={disabled}
            onClick={startRecording}
            className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-brand-50 text-slate-700 hover:text-brand-700 border border-slate-200 hover:border-brand-300 transition-all shadow-sm group"
            title="Speak your symptoms using local SraVaani voice-to-text"
          >
            <Mic className="w-4 h-4 text-brand-600 group-hover:scale-110 transition-transform" />
            <span>Voice Input (SraVaani)</span>
          </button>
        )}

        {state === 'permission_required' && (
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
            <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
            <span>Requesting microphone access...</span>
          </div>
        )}

        {state === 'recording' && (
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-all animate-pulse"
              title="Click to stop and transcribe"
            >
              <MicOff className="w-4 h-4" />
              <span>Stop Recording ({recordingSeconds}s)</span>
            </button>

            {/* Audio waveform meter */}
            <div className="flex items-center space-x-1 px-2 py-1 bg-slate-100 rounded-md border border-slate-200">
              <span className="text-[10px] text-slate-500 font-mono">16kHz</span>
              <div className="flex items-end space-x-0.5 h-4 w-12">
                {[40, 70, 100, 60, 30].map((h, i) => {
                  const barHeight = Math.max(15, Math.min(100, audioLevel * h * 1.5));
                  return (
                    <div
                      key={i}
                      className="w-1.5 bg-rose-500 rounded-sm transition-all duration-75"
                      style={{ height: `${barHeight}%` }}
                    />
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={cancelRecording}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
              title="Cancel recording"
            >
              <XCircle className="w-4 h-4" />
            </button>
          </div>
        )}

        {state === 'processing' && (
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-brand-50 text-brand-800 border border-brand-200 animate-pulse">
            <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
            <span>Transcribing with local SraVaani model...</span>
          </div>
        )}

        {state === 'ready' && (
          <div className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Transcript inserted! You can review & edit.</span>
          </div>
        )}

        {state === 'error' && (
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100"
            >
              <Mic className="w-4 h-4 text-rose-600" />
              <span>Retry Voice</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setState('idle');
                setErrorMessage(null);
              }}
              className="text-xs text-slate-500 hover:text-slate-700 underline"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {state === 'error' && errorMessage && (
        <div className="flex items-start space-x-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <p>{errorMessage}</p>
        </div>
      )}
    </div>
  );
};
