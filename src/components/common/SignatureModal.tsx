import React, { useRef, useState } from 'react';
import { X, Trash2, Check, Type, Pen, Upload } from 'lucide-react';

interface SignatureModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedSignatures: string[];
  onSelectSignature: (dataUrl: string) => void;
  onSaveSignature: (dataUrl: string) => void;
}

export const SignatureModal: React.FC<SignatureModalProps> = ({
  isOpen,
  onClose,
  savedSignatures,
  onSelectSignature,
  onSaveSignature,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<'draw' | 'type' | 'saved'>('draw');
  const [typedName, setTypedName] = useState('Alex Miller');
  const [isDrawing, setIsDrawing] = useState(false);

  if (!isOpen) return null;

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = '#2D261E';
    ctx.lineWidth = Math.max(1.5, (e.pressure || 0.5) * 4);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    setIsDrawing(true);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const endDraw = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const commitDraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    onSaveSignature(url);
    onSelectSignature(url);
    onClose();
  };

  const commitTyped = () => {
    const c = document.createElement('canvas');
    c.width = 360;
    c.height = 120;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.font = 'italic 38px Georgia, serif';
    ctx.fillStyle = '#2D261E';
    ctx.fillText(typedName || 'Signature', 20, 74);
    const url = c.toDataURL('image/png');
    onSaveSignature(url);
    onSelectSignature(url);
    onClose();
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSaveSignature(reader.result);
        onSelectSignature(reader.result);
        onClose();
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2D261E]/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-[#EBE4D8] warm-shadow-lg w-full max-w-md p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-base text-[#2D261E]">Digital Signature Vault</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-[#FAF6F0] text-[#6E6559]">
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setMode('draw')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
              mode === 'draw' ? 'bg-[#F5A623] text-[#2D261E]' : 'bg-[#FAF6F0] text-[#6E6559]'
            }`}
          >
            <Pen size={14} /> Draw
          </button>
          <button
            onClick={() => setMode('type')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
              mode === 'type' ? 'bg-[#F5A623] text-[#2D261E]' : 'bg-[#FAF6F0] text-[#6E6559]'
            }`}
          >
            <Type size={14} /> Type
          </button>
          <button
            onClick={() => setMode('saved')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold ${
              mode === 'saved' ? 'bg-[#F5A623] text-[#2D261E]' : 'bg-[#FAF6F0] text-[#6E6559]'
            }`}
          >
            Saved ({savedSignatures.length})
          </button>
        </div>

        {mode === 'draw' && (
          <div className="flex flex-col gap-3">
            <canvas
              ref={canvasRef}
              width={360}
              height={150}
              onPointerDown={startDraw}
              onPointerMove={moveDraw}
              onPointerUp={endDraw}
              onPointerLeave={endDraw}
              className="w-full h-36 bg-[#FAF6F0] rounded-2xl border border-dashed border-[#D8CEBF] touch-none cursor-crosshair"
            />
            <div className="flex items-center justify-between">
              <button
                onClick={clearCanvas}
                className="px-3 py-2 text-xs font-bold text-[#6E6559] hover:text-[#2D261E] flex items-center gap-1"
              >
                <Trash2 size={14} /> Clear
              </button>
              <label className="px-3 py-2 text-xs font-bold text-[#1E88E5] cursor-pointer flex items-center gap-1">
                <Upload size={14} /> Upload PNG
                <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
              </label>
              <button
                onClick={commitDraw}
                className="px-4 py-2 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl flex items-center gap-1"
              >
                <Check size={14} /> Use Signature
              </button>
            </div>
          </div>
        )}

        {mode === 'type' && (
          <div className="flex flex-col gap-3">
            <input
              type="text"
              value={typedName}
              onChange={(e) => setTypedName(e.target.value)}
              className="px-3.5 py-2.5 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-sm font-semibold text-[#2D261E]"
              placeholder="Type your full name"
            />
            <div className="p-4 bg-[#FAF6F0] rounded-2xl border border-[#EBE4D8] text-center italic text-3xl font-serif text-[#2D261E]">
              {typedName || 'Signature'}
            </div>
            <button
              onClick={commitTyped}
              className="w-full py-2.5 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
            >
              Insert Typed Signature
            </button>
          </div>
        )}

        {mode === 'saved' && (
          <div className="max-h-56 overflow-y-auto space-y-2">
            {savedSignatures.length === 0 ? (
              <p className="text-xs text-[#6E6559] text-center py-6">
                No saved signatures yet. Draw or type one to store it in your local vault.
              </p>
            ) : (
              savedSignatures.map((sig, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    onSelectSignature(sig);
                    onClose();
                  }}
                  className="p-3 bg-[#FAF6F0] rounded-2xl border border-[#EBE4D8] hover:border-[#F5A623] cursor-pointer flex items-center justify-center"
                >
                  <img src={sig} alt={`Saved signature ${idx + 1}`} className="max-h-16 object-contain" />
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
