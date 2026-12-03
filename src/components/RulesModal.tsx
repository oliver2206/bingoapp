import React from 'react';
import { X } from 'lucide-react';
import { WIN_PATTERN_OPTIONS } from '../utils/bingoEngine';
import { PatternMiniGrid } from './PatternMiniGrid';

interface RulesModalProps {
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div className="w-full max-w-2xl bg-white rounded-xl border border-stone-200 shadow-lg overflow-hidden my-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
          <h2 id="rules-modal-title" className="font-display text-lg font-bold text-stone-900">
            How Automatic Bingo Checking Works
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-stone-700">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <h3 className="font-semibold text-stone-900">1. Call Numbers 1–75 (Admin Panel)</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Sign in to the Admin Panel and click any 1–75 box, type a number and press Enter,
                or click <strong className="text-stone-900">Draw Next</strong>.
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="font-semibold text-stone-900">2. Automatic Pop-Up & Live Sync</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Home Bingo cards update in real time and automatically pop up a{' '}
                <strong className="text-emerald-700">Winner Preview</strong> showing the winning
                card serial number as soon as a pattern completes.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-stone-900">
              3. Supported Win Patterns ({WIN_PATTERN_OPTIONS.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {WIN_PATTERN_OPTIONS.map((opt) => (
                <div
                  key={opt.id}
                  className="flex items-start gap-3 border border-stone-200 rounded-lg p-3 bg-stone-50"
                >
                  <div className="pt-0.5">
                    <PatternMiniGrid coords={opt.previewCoords} active size="md" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-stone-900">{opt.label}</div>
                    <p className="text-[11px] text-stone-600 leading-snug mt-0.5">
                      {opt.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#0B3D26] transition-colors cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
