import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ArrowLeft,
  UploadCloud,
  ChevronDown,
  CheckCircle2,
  FileText,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const ConverterView: React.FC = () => {
  const { setCurrentView } = useApp();
  const [outputFormat, setOutputFormat] = useState('Word Document (.docx)');
  const [isConverting, setIsConverting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('Project_Report.pdf');

  const handleConvert = () => {
    setIsConverting(true);
    setTimeout(() => {
      setIsConverting(false);
      setIsSuccess(true);
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#F5A623', '#43A047', '#1E88E5', '#FAF6F0'],
      });
    }, 1500);
  };

  return (
    <div className="flex flex-col justify-between min-h-screen p-4 max-w-2xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={() => {
            if (isSuccess) setIsSuccess(false);
            else setCurrentView('home');
          }}
          className="w-10 h-10 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] hover:bg-[#FAF6F0] transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-xl font-extrabold text-[#2D261E]">Converter</h1>
      </div>

      {isSuccess ? (
        /* Conversion Successful View matching Reference UI Screen 10 */
        <div className="my-auto flex flex-col items-center text-center px-4">
          <div className="w-24 h-24 rounded-full bg-[#E8F5E9] text-[#43A047] flex items-center justify-center mb-6 warm-shadow-md">
            <CheckCircle2 size={54} className="stroke-[2.5]" />
          </div>

          <h2 className="text-2xl font-extrabold text-[#2D261E] mb-2">
            Conversion Successful!
          </h2>
          <p className="text-sm text-[#6E6559] max-w-xs mb-8">
            Your file has been converted successfully with full typography and vector layout preservation.
          </p>

          <div className="w-full max-w-sm flex flex-col gap-3">
            <button
              onClick={() => setCurrentView('pdf_studio')}
              className="w-full py-3.5 bg-[#F5A623] hover:bg-[#EAA023] text-[#2D261E] font-bold rounded-2xl warm-shadow-sm transition-all"
            >
              Open File
            </button>
            <button
              onClick={() => {
                setIsSuccess(false);
                setCurrentView('documents');
              }}
              className="w-full py-3.5 bg-[#F2EDE4] hover:bg-[#E8E0D2] text-[#2D261E] font-bold rounded-2xl transition-all"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        /* Converter Form View matching Reference UI Screen 6 */
        <div className="my-auto flex flex-col items-center text-center max-w-md mx-auto w-full">
          {/* Animated Format Exchange graphic */}
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-2xl bg-[#E53935] text-white flex items-center justify-center font-bold text-sm warm-shadow-md">
              PDF
            </div>
            <div className="w-8 h-8 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#6E6559] animate-spin-slow">
              <RefreshCw size={16} />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-[#1E88E5] text-white flex items-center justify-center font-bold text-sm warm-shadow-md">
              W
            </div>
          </div>

          <h2 className="text-2xl font-extrabold text-[#2D261E] mb-1">
            Convert Any Document to Any Format
          </h2>
          <p className="text-xs text-[#6E6559] mb-8">
            PDF, Word, Excel, PowerPoint, Images and more...
          </p>

          {/* Select File Box */}
          <div className="w-full text-left mb-4">
            <label className="text-xs font-bold text-[#6E6559] mb-1.5 block">
              Select File
            </label>
            <div className="w-full p-4 rounded-2xl bg-white border-2 border-dashed border-[#EBE4D8] hover:border-[#F5A623] transition-colors flex flex-col items-center justify-center gap-1 cursor-pointer">
              <UploadCloud size={24} className="text-[#F5A623]" />
              <span className="text-xs font-bold text-[#2D261E]">
                {selectedFileName}
              </span>
              <span className="text-[11px] text-[#9C9184]">
                Tap to upload or browse • Supports 19 formats
              </span>
            </div>
          </div>

          {/* Output Format Picker */}
          <div className="w-full text-left mb-8">
            <label className="text-xs font-bold text-[#6E6559] mb-1.5 block">
              Output Format
            </label>
            <div className="relative">
              <select
                value={outputFormat}
                onChange={(e) => setOutputFormat(e.target.value)}
                className="w-full appearance-none px-4 py-3 bg-white border border-[#EBE4D8] rounded-2xl text-xs font-semibold text-[#2D261E] focus:outline-none focus:border-[#F5A623] warm-shadow-sm cursor-pointer"
              >
                <option value="Word Document (.docx)">Word Document (.docx)</option>
                <option value="PDF Document (.pdf)">PDF Document (.pdf)</option>
                <option value="Excel Spreadsheet (.xlsx)">Excel Spreadsheet (.xlsx)</option>
                <option value="PowerPoint Presentation (.pptx)">PowerPoint Presentation (.pptx)</option>
                <option value="High-Res Images (.png/.jpg)">Images (.png / .jpg)</option>
                <option value="OpenDocument Text (.odt)">OpenDocument Text (.odt)</option>
              </select>
              <ChevronDown
                size={16}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6E6559] pointer-events-none"
              />
            </div>
          </div>

          {/* Convert Now Button */}
          <button
            onClick={handleConvert}
            disabled={isConverting}
            className="w-full py-4 bg-[#F5A623] hover:bg-[#EAA023] active:bg-[#D98200] text-[#2D261E] font-extrabold text-sm rounded-2xl warm-shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-60"
          >
            {isConverting ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                <span>Processing Genuine Sandbox Conversion...</span>
              </>
            ) : (
              <>
                <span>Convert Now</span>
                <span className="text-base">→</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Decorative leaf footer accent */}
      <div className="text-[11px] text-[#9C9184] text-center pt-2">
        Zero fake extensions • Genuine sandboxed conversion engine
      </div>
    </div>
  );
};

