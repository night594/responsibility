import React from 'react';
import { LEARNING_STAGES } from '../shared/systemPrompt.ts';

export const PedagogicalGuide: React.FC = () => {
  const sections = [
    {
      title: '01. Roles: Coach vs. Student',
      body: 'You are the MAIN WRITER. The AI coach guides, asks focused Socratic questions, suggests B1–B2 vocabulary, and gives diagnostic feedback—but never writes your paragraph or invents your life experiences.',
    },
    {
      title: '02. Socratic Questioning',
      body: 'Instead of giving ready-made answers, each coaching turn ends with one focused question (under 25 words) designed to help you clarify your own thinking step by step.',
    },
    {
      title: '03. Independent English Writing (120–150 Words)',
      body: 'Use the Independent Writing Studio to craft your paragraph in your own words. You can turn on Independent Writing Mode to focus without distractions, use the 15-minute timer, and submit unfinished drafts whenever you want formative guidance.',
    },
    {
      title: '04. Flexible 8-Stage Writing Workflow',
      body: 'You move through the stages at your own pace—never forced by message count. You can stay on any stage as long as needed or return to earlier stages anytime.',
    },
    {
      title: '05. Brainstorming & Anti-Writer’s-Block Techniques',
      body: 'If you feel stuck ("Mình bị bí ý tưởng"), the coach activates supportive techniques—Idea Starters, Small-Step Thinking, Contrasting Choices (A vs. B), Personal Connections, and Idea Expansion—so you always have a gentle next step.',
    },
    {
      title: '06. Active Vocabulary Learning',
      body: 'Save useful B1–B2 words with Vietnamese meanings, collocations, and unrelated example sentences. Replace repetitive basic words (good, bad, important, big, make, help, get, very) consciously and practice one task at a time.',
    },
    {
      title: '07. Critical Thinking & Self-Correction',
      body: 'When you submit a draft, feedback follows four strict sections: (1) What I Did Well, (2) What Needs Improvement (max 3 priority areas with hints), (3) Grammar & Vocabulary Awareness table, and (4) My Next Challenge. You always make the revisions yourself.',
    },
    {
      title: '08. Adaptive Learning & Progress Tracking',
      body: 'The coach simplifies language when you struggle and introduces deeper reasoning and B2 vocabulary as you grow. Your Progress Tracker records only genuine observed evidence from your sessions, drafts, and vocabulary practice.',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111C22]">
        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Socratic Chatbot Guide
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Core philosophy: <strong className="text-cyan-800 dark:text-cyan-300">You are the GUIDE. I am the MAIN WRITER.</strong> (AI dẫn dắt tư duy; bạn là người trực tiếp viết bài.)
        </p>
        <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-[#F6FAFA] p-2.5 dark:border-slate-800 dark:bg-slate-900/50">
            <strong className="text-cyan-800 dark:text-cyan-300">1. Chat mở ý:</strong> Nhập chủ đề bất kỳ và trả lời câu hỏi gợi ý.
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F6FAFA] p-2.5 dark:border-slate-800 dark:bg-slate-900/50">
            <strong className="text-cyan-800 dark:text-cyan-300">2. Gom ý &amp; từ:</strong> Lưu từ vựng và ghi ý vào Idea Board.
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F6FAFA] p-2.5 dark:border-slate-800 dark:bg-slate-900/50">
            <strong className="text-cyan-800 dark:text-cyan-300">3. Tự viết &amp; sửa:</strong> Viết 120–150 từ, nộp bài và tự chỉnh sửa.
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {sections.map((sec) => (
          <div
            key={sec.title}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111C22]"
          >
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {sec.title}
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {sec.body}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111C22]">
        <h4 className="font-display mb-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
          8 Writing Stages
        </h4>
        <div className="grid gap-2 sm:grid-cols-2">
          {LEARNING_STAGES.map((st) => (
            <div
              key={st.id}
              className="rounded-lg border border-slate-200 bg-[#F6FAFA] p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/50"
            >
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Stage {st.id}: {st.title} ({st.vietnamese})
              </div>
              <div className="mt-0.5 text-slate-600 dark:text-slate-400">
                {st.shortDesc}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
