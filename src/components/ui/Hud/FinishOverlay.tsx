import React from "react";

interface FinishOverlayProps {
  onClose: () => void;
  results?: unknown;
}

const FinishOverlay: React.FC<FinishOverlayProps> = ({ onClose, results }) => {
  return (
    <div className="absolute inset-0 z-30 bg-black/80 backdrop-blur-sm flex items-center justify-center">
      <div className="bg-black/60 border border-white/10 rounded-xl p-6 text-white font-montserrat min-w-[320px]">
        <div className="text-center mb-4">
          <div className="text-2xl font-bold text-red-400">ROUND FINISHED</div>
          <div className="text-sm text-white/70">Thanks for playing!</div>
        </div>
        <pre className="text-xs text-white/70 max-h-56 overflow-auto whitespace-pre-wrap">
          {results ? JSON.stringify(results, null, 2) : ""}
        </pre>
        <div className="mt-4 flex justify-center">
          <button
            className="bg-red-600 hover:bg-red-500 rounded px-4 py-2"
            onClick={onClose}
          >
            Go to main menu
          </button>
        </div>
      </div>
    </div>
  );
};

export default FinishOverlay;
