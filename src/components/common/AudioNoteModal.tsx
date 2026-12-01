import React, { useRef, useState } from 'react';
import { Mic, Square, Check, X } from 'lucide-react';

interface AudioNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveAudio: (audioDataUrl: string, durationSec: number, label: string) => void;
}

export const AudioNoteModal: React.FC<AudioNoteModalProps> = ({
  isOpen,
  onClose,
  onSaveAudio,
}) => {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [label, setLabel] = useState('Field Voice Note');
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  if (!isOpen) return null;

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') setAudioUrl(reader.result);
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError('Microphone permission unavailable in this browser/device.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    setRecording(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2D261E]/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-[#EBE4D8] warm-shadow-lg w-full max-w-sm p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-base text-[#2D261E]">Record Audio Note Pin</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-[#FAF6F0] text-[#6E6559]">
            <X size={18} />
          </button>
        </div>

        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Voice memo title"
          className="px-3.5 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold text-[#2D261E]"
        />

        {error && <p className="text-xs text-[#D32F2F] bg-[#FDE8E8] p-2.5 rounded-xl">{error}</p>}

        <div className="flex flex-col items-center gap-3 py-3 bg-[#FAF6F0] rounded-2xl border border-[#EBE4D8]">
          <div className="text-2xl font-extrabold font-mono text-[#2D261E]">
            00:{String(seconds).padStart(2, '0')}
          </div>
          {!recording ? (
            <button
              onClick={startRecording}
              className="px-5 py-2.5 bg-[#E53935] text-white rounded-full text-xs font-bold flex items-center gap-2 warm-shadow-sm"
            >
              <Mic size={16} /> Start Recording
            </button>
          ) : (
            <button
              onClick={stopRecording}
              className="px-5 py-2.5 bg-[#2D261E] text-white rounded-full text-xs font-bold flex items-center gap-2 animate-pulse"
            >
              <Square size={14} /> Stop Recording
            </button>
          )}
        </div>

        {audioUrl && (
          <div className="flex flex-col gap-3">
            <audio controls src={audioUrl} className="w-full h-9" />
            <button
              onClick={() => {
                onSaveAudio(audioUrl, seconds, label);
                onClose();
              }}
              className="w-full py-2.5 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
            >
              <Check size={14} /> Attach Audio Pin to Page
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
