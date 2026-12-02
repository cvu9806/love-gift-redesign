import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2, Upload } from 'lucide-react';
import { Locale } from '../types/gift';

interface VoiceRecorderProps {
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
  locale: Locale;
  compact?: boolean;
  label?: string;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  value,
  onChange,
  locale,
  compact = false,
  label,
}) => {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError(
        locale === 'vi'
          ? 'Trình duyệt không hỗ trợ ghi âm trực tiếp. Bạn có thể tải file ghi âm lên.'
          : 'Browser recording unavailable. You can upload an audio file instead.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => onChange(String(reader.result));
        reader.readAsDataURL(blob);
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setSeconds(0);
      timerRef.current = window.setInterval(() => {
        setSeconds((prev) => {
          if (prev >= 89) {
            stopRecording();
            return 90;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setError(
        locale === 'vi'
          ? 'Không truy cập được Micro. Hãy cấp quyền Micro hoặc tải file ghi âm sẵn.'
          : 'Microphone access denied. Allow mic permission or upload an audio clip.'
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleAudioUpload = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError(locale === 'vi' ? 'File âm thanh tối đa 10MB.' : 'Audio file must be under 10MB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result));
    reader.readAsDataURL(file);
  };

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <div className={compact ? 'space-y-2' : 'rounded-2xl border border-white/12 bg-black/30 p-4 space-y-3'}>
      {label && (
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
          <Mic className="h-4 w-4" />
          <span>{label}</span>
        </div>
      )}

      {value ? (
        <div className="flex flex-wrap items-center gap-2">
          <audio src={value} controls className="h-9 flex-1 min-w-[200px]" />
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/35 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{locale === 'vi' ? 'Xóa' : 'Remove'}</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5">
          {recording ? (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-4 py-2 text-xs font-semibold text-white animate-pulse cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>
                {locale === 'vi' ? 'Dừng ghi âm' : 'Stop'} ({mm}:{ss})
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/45 bg-rose-400/15 px-4 py-2 text-xs font-medium text-rose-200 hover:bg-rose-400/25 cursor-pointer"
            >
              <Mic className="h-3.5 w-3.5" />
              <span>{locale === 'vi' ? 'Ghi âm giọng nói' : 'Record Voice'}</span>
            </button>
          )}

          {!recording && (
            <label className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-stone-300 hover:bg-white/10 cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              <span>{locale === 'vi' ? 'Hoặc tải file MP3/M4A' : 'Or upload audio'}</span>
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => handleAudioUpload(e.target.files)}
                className="hidden"
              />
            </label>
          )}
        </div>
      )}

      {error && <p className="text-[11px] text-rose-400">{error}</p>}
    </div>
  );
};
