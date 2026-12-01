import React, { useMemo, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { X, Check } from 'lucide-react';

interface EquationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertEquation: (latex: string) => void;
}

export const EquationModal: React.FC<EquationModalProps> = ({
  isOpen,
  onClose,
  onInsertEquation,
}) => {
  const [latex, setLatex] = useState('M_{max} = \\frac{w L^2}{8}');

  const renderedHtml = useMemo(() => {
    try {
      return katex.renderToString(latex || 'E = mc^2', { throwOnError: false });
    } catch {
      return latex;
    }
  }, [latex]);

  if (!isOpen) return null;

  const presets = [
    'M_{max} = \\frac{w L^2}{8}',
    '\\sigma = \\frac{M \\cdot y}{I}',
    'A = \\pi r^2',
    'Q = A \\cdot v',
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#2D261E]/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-[#EBE4D8] warm-shadow-lg w-full max-w-md p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-base text-[#2D261E]">Insert LaTeX Equation</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-[#FAF6F0] text-[#6E6559]">
            <X size={18} />
          </button>
        </div>

        <textarea
          rows={2}
          value={latex}
          onChange={(e) => setLatex(e.target.value)}
          className="w-full px-3.5 py-2.5 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl font-mono text-xs text-[#2D261E]"
        />

        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button
              key={p}
              onClick={() => setLatex(p)}
              className="px-2.5 py-1 bg-[#FAF6F0] hover:bg-[#FEF6E8] border border-[#EBE4D8] rounded-lg text-[10px] font-mono text-[#6E6559]"
            >
              {p}
            </button>
          ))}
        </div>

        <div
          className="p-4 bg-[#FAF6F0] rounded-2xl border border-[#EBE4D8] text-center text-lg text-[#2D261E] overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: renderedHtml }}
        />

        <button
          onClick={() => {
            onInsertEquation(latex);
            onClose();
          }}
          className="w-full py-2.5 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
        >
          <Check size={14} /> Place Equation on Page
        </button>
      </div>
    </div>
  );
};
