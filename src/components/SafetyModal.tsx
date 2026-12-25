import { useState } from 'react';
import { ChevronLeft, ChevronRight, ShieldAlert, Ban, ShieldCheck } from 'lucide-react';
import { REPORT_CATEGORIES, ReportCategoryOption } from '../lib/catalog';

interface SafetyModalProps {
  open: boolean;
  onClose: () => void;
  targetId: string;
  targetName: string;
  targetType: 'user' | 'room' | 'message';
  onSubmitReport: (reason: string, details: string) => Promise<void>;
  onBlockUser?: () => Promise<void>;
  isBlocked?: boolean;
}

export function SafetyModal({
  open,
  onClose,
  targetName,
  targetType,
  onSubmitReport,
  onBlockUser,
  isBlocked,
}: SafetyModalProps) {
  const [selected, setSelected] = useState<ReportCategoryOption | null>(null);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setSelected(null);
    setDetails('');
    setDone(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    try {
      await onSubmitReport(selected.reason, details);
      setDone(true);
      setTimeout(() => {
        handleClose();
      }, 1300);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={handleClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#f5f6fa] rounded-t-[28px] sm:rounded-[28px] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col animate-soft-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean White Header */}
        <div className="bg-white px-4 h-14 flex items-center justify-between border-b border-slate-100 shrink-0">
          <button
            type="button"
            onClick={() => (selected && !done ? setSelected(null) : handleClose())}
            aria-label="Back"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h3 className="font-display font-bold text-base text-slate-900">
            Report {targetType === 'room' ? 'Room' : 'User'}
          </h3>
          <span className="w-9" />
        </div>

        {done ? (
          <div className="bg-white py-12 px-6 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <p className="font-display font-bold text-lg text-slate-900">Report Submitted</p>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Our safety system has logged your report for <strong>{targetName}</strong>.
              Confirmed abuse or Under 13 violations are automatically suspended.
            </p>
          </div>
        ) : !selected ? (
          <div className="flex-1 overflow-y-auto pb-safe">
            <p className="px-5 pt-4 pb-2 text-xs font-semibold text-slate-500">
              Select Violation Type for <span className="text-slate-800">{targetName}</span>
            </p>
            <div className="bg-white divide-y divide-slate-100 border-y border-slate-100">
              {REPORT_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelected(cat)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {cat.severity === 'critical' && (
                        <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
                      )}
                      <span
                        className={`text-sm font-medium ${
                          cat.severity === 'critical' ? 'text-rose-600 font-semibold' : 'text-slate-800'
                        }`}
                      >
                        {cat.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">{cat.description}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                </button>
              ))}
            </div>

            {onBlockUser && targetType === 'user' && (
              <div className="mt-4 bg-white border-y border-slate-100">
                <button
                  type="button"
                  onClick={async () => {
                    await onBlockUser();
                    handleClose();
                  }}
                  className="w-full px-5 py-3.5 flex items-center justify-center gap-2 text-sm font-semibold text-rose-500 hover:bg-rose-50/50 cursor-pointer"
                >
                  <Ban className="w-4 h-4" />
                  {isBlocked ? 'Unblock this user' : 'Block this user'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white flex-1 overflow-y-auto p-5 space-y-4 pb-safe">
            <div
              className={`rounded-2xl p-3.5 border ${
                selected.severity === 'critical'
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <p className="text-sm font-display font-bold">{selected.label}</p>
              <p className="text-[11px] opacity-80 mt-0.5">{selected.description}</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Tell us what happened (optional)
              </label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value.slice(0, 400))}
                rows={4}
                placeholder="Write details about the violation, voice room message, or behavior..."
                className="w-full rounded-2xl border border-slate-200 px-3.5 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-300 resize-none"
              />
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-[11px] text-amber-800 leading-relaxed">
              Room owners and confirmed multi-user reports for <strong>Under 13</strong>,{' '}
              <strong>Abusive Language (Gali)</strong>, or <strong>Hacking/Cheating</strong> trigger
              immediate server-side suspension.
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="px-4 py-3 rounded-full border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-3 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 text-white text-sm font-display font-bold hover:brightness-105 cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
