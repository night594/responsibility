import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, BookOpen, Compass, PenLine, Sparkles, X } from 'lucide-react';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ isOpen, onClose }) => {
  const steps = [
    {
      icon: <Compass className="h-4 w-4 text-cyan-700 dark:text-cyan-300" aria-hidden="true" />,
      cardTone:
        'border-cyan-200/80 bg-cyan-50/60 dark:border-cyan-900/60 dark:bg-cyan-950/30',
      iconTone: 'bg-cyan-100 dark:bg-cyan-900/70',
      titleTone: 'text-cyan-900 dark:text-cyan-200',
      title: '1. Chọn chủ đề:',
      line: 'Nhập đề bài vào chat & trả lời gợi ý.',
    },
    {
      icon: <BookOpen className="h-4 w-4 text-indigo-700 dark:text-indigo-300" aria-hidden="true" />,
      cardTone:
        'border-indigo-200/80 bg-indigo-50/60 dark:border-indigo-900/60 dark:bg-indigo-950/30',
      iconTone: 'bg-indigo-100 dark:bg-indigo-900/70',
      titleTone: 'text-indigo-900 dark:text-indigo-200',
      title: '2. Gom ý & từ:',
      line: 'Lưu từ B1–B2 hay lên Idea Board.',
    },
    {
      icon: <PenLine className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />,
      cardTone:
        'border-amber-200/80 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/30',
      iconTone: 'bg-amber-100 dark:bg-amber-900/70',
      titleTone: 'text-amber-900 dark:text-amber-200',
      title: '3. Tự viết & sửa:',
      line: 'Viết 120–150 từ & bấm Submit Draft.',
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="onboarding-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-3xl border border-cyan-200/80 bg-white p-6 shadow-2xl sm:p-7 dark:border-cyan-800/70 dark:bg-[#111C22]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hướng dẫn"
              className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="mb-5 pr-8">
              <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-800 dark:text-cyan-300">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Socratic Chatbot</span>
              </div>
              <h2
                id="onboarding-title"
                className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
              >
                Bạn cần làm gì?
              </h2>
            </div>

            <div className="space-y-2.5">
              {steps.map((step) => (
                <div
                  key={step.title}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3 ${step.cardTone}`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${step.iconTone}`}
                  >
                    {step.icon}
                  </div>
                  <p className="min-w-0 truncate text-xs sm:text-[13px] text-slate-700 dark:text-slate-300">
                    <strong className={`font-semibold ${step.titleTone}`}>
                      {step.title}
                    </strong>{' '}
                    {step.line}
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-cyan-700 px-5 py-3 text-sm font-semibold text-white shadow-md transition-colors hover:bg-cyan-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700"
            >
              <span>Bắt đầu ngay</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
