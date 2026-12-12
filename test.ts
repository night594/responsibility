import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './server.ts';
import {
  countWords,
  detectBasicWords,
  detectWritersBlock,
  enforceWordLimitOnQuestion,
  processCoachRequest,
  validateAndNormalizeCoachResponse,
  type CoachRequestBody,
  type GeminiClientLike,
} from './src/server/coachService.ts';
import { evaluateWritingSubmission } from './src/server/examinerService.ts';
import { AUTHORITATIVE_SYSTEM_PROMPT, WELCOME_MESSAGE } from './src/shared/systemPrompt.ts';
import { createEmptyIdeaBoard, createEmptyLearningRecords } from './src/utils/storage.ts';

async function runTests() {
  console.log('Running Study with AI automated verification tests...\n');

  // 1. Authoritative system prompt & welcome message checks
  assert.ok(
    AUTHORITATIVE_SYSTEM_PROMPT.includes('You are the GUIDE. I am the MAIN WRITER.'),
    'System prompt must contain core philosophy'
  );
  assert.ok(
    WELCOME_MESSAGE.includes('You can choose ANY topic you like.'),
    'Welcome message must match specification'
  );
  console.log('PASS 1: Authoritative system prompt & welcome message verified.');

  // 2. Writer's block & basic word detection
  assert.equal(detectWritersBlock("I don't know what to write"), true);
  assert.equal(detectWritersBlock('Mình bị bí ý tưởng quá'), true);
  assert.equal(detectWritersBlock('Write this paragraph for me'), true);
  assert.equal(detectWritersBlock('I think recycling helps our school'), false);
  assert.deepEqual(detectBasicWords('This is very good and important for big cities'), [
    'good',
    'important',
    'big',
    'very',
  ]);
  console.log('PASS 2: Writer’s block and basic overused word detection verified.');

  // 3. Question word limit enforcement (<= 25 words, 1 question)
  const longQ =
    'Why do you think students in high school should spend more time practicing independent English writing every single day instead of memorizing sample essays? And how does that help?';
  const enforced = enforceWordLimitOnQuestion(longQ, 25);
  assert.ok(countWords(enforced) <= 25, `Expected <= 25 words, got ${countWords(enforced)}`);
  assert.equal((enforced.match(/\?/g) || []).length, 1, 'Expected exactly one question mark');
  console.log('PASS 3: Socratic single-question <= 25-word enforcement verified.');

  // 4. Vocabulary assistance must NEVER alter stage
  const vocabNorm = validateAndNormalizeCoachResponse(
    {
      encouragingSentence: 'Great job asking for precise words!',
      explanatorySupport: 'Here are useful expressions.',
      socraticQuestion: 'Which two words best fit your first reason?',
      vocabularyItems: [],
      suggestedStage: 5,
      suggestedIdeas: [],
      observedEvidence: {
        skillsObserved: ['Vocabulary Accuracy'],
        struggles: [],
        strengths: ['Active vocabulary inquiry'],
        repeatedBasicWords: [],
        adaptiveHint: 'maintain',
      },
    },
    'vocabulary_assistance',
    2
  );
  assert.equal(
    vocabNorm.normalized.suggestedStage,
    null,
    'Vocabulary assistance must not suggest a stage change'
  );
  console.log('PASS 4: Vocabulary assistance stage-lock rule verified.');

  // 5. Non-generation guardrail blocks copy-ready essay & repairs safely
  let callCount = 0;
  const mockRefusingClient: GeminiClientLike = {
    async generateCoachJson({ systemInstruction }) {
      callCount++;
      assert.equal(
        systemInstruction,
        AUTHORITATIVE_SYSTEM_PROMPT,
        'Backend must pass authoritative system prompt to Gemini'
      );
      if (callCount === 1) {
        return JSON.stringify({
          encouragingSentence: 'Sure, let us look at this.',
          explanatorySupport:
            'Here is a sample paragraph: Technology helps students study faster and better in modern schools...',
          socraticQuestion: 'Do you like this paragraph?',
          vocabularyItems: [],
          suggestedStage: null,
          suggestedIdeas: [],
          observedEvidence: {
            skillsObserved: [],
            struggles: [],
            strengths: [],
            repeatedBasicWords: [],
            adaptiveHint: 'maintain',
          },
        });
      }
      return JSON.stringify({
        encouragingSentence: 'I understand you want help getting started!',
        explanatorySupport:
          'Remember, I cannot write the paragraph for you, because your own thinking matters most. Let us start with one small opinion.',
        socraticQuestion: 'Do you think smartphones help or distract students more in class?',
        vocabularyItems: [],
        suggestedStage: null,
        suggestedIdeas: [],
        observedEvidence: {
          skillsObserved: ['Writing Independence'],
          struggles: ['Requested full paragraph'],
          strengths: [],
          repeatedBasicWords: [],
          adaptiveHint: 'simplify',
        },
      });
    },
  };

  const baseReq: CoachRequestBody = {
    mode: 'regular_coaching',
    message: 'Write this paragraph for me about smartphones in class.',
    history: [],
    currentStage: 1,
    topic: 'Smartphones in class',
    ideaBoard: createEmptyIdeaBoard(),
    vocabularyBank: [],
    draft: '',
    learningRecords: createEmptyLearningRecords(),
  };

  const nonGenResult = await processCoachRequest(baseReq, mockRefusingClient, 'gemini-4-hydrogen');
  assert.equal(callCount, 2, 'Expected automatic compliance retry when violation detected');
  assert.ok(
    !nonGenResult.explanatorySupport.toLowerCase().includes('here is a sample paragraph'),
    'Copy-ready paragraph must not reach student'
  );
  console.log('PASS 5: Non-generation compliance retry & refusal verified.');

  // 6. Diagnostic Feedback 4-part structure verification
  const mockFeedbackClient: GeminiClientLike = {
    async generateCoachJson() {
      return JSON.stringify({
        encouragingSentence: 'Your main opinion is clear from the opening sentence.',
        explanatorySupport: '',
        socraticQuestion: 'How could you add one specific school example to support your first reason?',
        vocabularyItems: [],
        suggestedStage: 8,
        suggestedIdeas: [],
        observedEvidence: {
          skillsObserved: ['Argument Development', 'Grammar Awareness'],
          struggles: ['Repetitive word "good"'],
          strengths: ['Clear stance'],
          repeatedBasicWords: ['good'],
          adaptiveHint: 'maintain',
        },
        feedbackDetails: {
          didWell: 'Your main opinion is clear from the opening sentence.',
          needsImprovement: [
            {
              quote: 'Phones are very good for study.',
              issue: 'Basic adjective "good" is vague.',
              whyItMatters: 'More precise vocabulary strengthens your academic tone.',
              selfCorrectionHint: 'Try replacing "very good" with an adjective meaning helpful or effective.',
            },
          ],
          grammarVocabTable: [
            {
              myExpression: 'Phones are very good for study.',
              whatIsWrong: 'Vague vocabulary + missing article or gerund ("studying").',
              hintToImprove: 'Use a more specific adjective and change "study" to a noun or -ing form.',
            },
          ],
          nextChallengeQuestion: 'Which specific adjective and verb form can replace "very good for study"?',
        },
      });
    },
  };

  const feedbackResult = await processCoachRequest(
    {
      ...baseReq,
      mode: 'draft_feedback',
      currentStage: 8,
      message: 'Please review my draft.',
      draft: 'In my opinion, smartphones should be allowed in class. Phones are very good for study.',
    },
    mockFeedbackClient,
    'gemini-4-hydrogen'
  );

  assert.ok(feedbackResult.feedbackDetails, 'Diagnostic feedback details must be present');
  assert.ok(feedbackResult.explanatorySupport.includes('1. What I Did Well'));
  assert.ok(feedbackResult.explanatorySupport.includes('2. What Needs Improvement'));
  assert.ok(feedbackResult.explanatorySupport.includes('3. Grammar & Vocabulary Awareness'));
  assert.ok(feedbackResult.explanatorySupport.includes('4. My Next Challenge'));
  console.log('PASS 6: 4-part Diagnostic Feedback structure verified.');

  // 7. Express HTTP routes (/api/health & /api/coach/chat) & security check (no key leaked)
  const app = createApp({ geminiClient: mockFeedbackClient, model: 'gemini-4-hydrogen' });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthBody = (await healthRes.json()) as Record<string, unknown>;
    assert.equal(healthBody.ok, true);
    assert.equal('apiKey' in healthBody, false, 'API key must never appear in /api/health');

    const chatRes = await fetch(`${baseUrl}/api/coach/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...baseReq,
        mode: 'draft_feedback',
        draft: 'Smartphones help students search facts quickly.',
      }),
    });
    assert.equal(chatRes.status, 200);
    const chatBody = (await chatRes.json()) as { ok: boolean; data: { socraticQuestion: string } };
    assert.equal(chatBody.ok, true);
    assert.ok(chatBody.data.socraticQuestion.endsWith('?'));
  } finally {
    server.close();
  }
  console.log('PASS 7: HTTP endpoints (/api/health, /api/coach/chat) & secret isolation verified.');

  // 8. Native Examiner Evaluation service & /api/writing/evaluate endpoint
  const mockExaminerClient: GeminiClientLike = {
    async generateCoachJson({ contents }) {
      assert.ok(contents.includes('IELTS Band Score'), 'Selected scoring scale must reach prompt');
      return JSON.stringify({
        overallScore: {
          scaleLabel: 'IELTS Band Score (0.0 - 9.0)',
          scoreValue: 'Band 6.5',
          taskCompletionComment:
            'Bài viết trả lời đúng trọng tâm đề bài, bố cục rõ ràng nhưng cần cải thiện tính chính xác ngữ pháp.',
        },
        strengths: [
          'Câu mở bài nêu quan điểm rõ ràng ngay từ đầu.',
          'Sử dụng tốt từ nối "Furthermore" để phát triển ý.',
        ],
        errorCorrections: [
          {
            originalSentence: 'Students can learning faster with phones.',
            correctedSentence: 'Students can learn faster with smartphones.',
            explanation: 'Sau động từ khuyết thiếu "can" cần dùng động từ nguyên mẫu "learn".',
          },
        ],
        upgrades: [
          {
            original: 'very good for study',
            upgraded: 'highly conducive to academic learning',
            note: 'Cụm từ trang trọng và tự nhiên hơn trong văn viết học thuật.',
          },
        ],
        rewrittenVersion:
          'Smartphones can be highly conducive to academic learning when used responsibly in class, as they allow students to access reliable information quickly.',
      });
    },
  };

  const evalResult = await evaluateWritingSubmission(
    {
      draft: 'Students can learning faster with phones. Phones are very good for study.',
      topic: 'Smartphones in class',
      scoringScale: 'ielts_band',
    },
    mockExaminerClient,
    'gemini-4-hydrogen'
  );
  assert.equal(evalResult.scale, 'ielts_band');
  assert.equal(evalResult.overallScore.scoreValue, 'Band 6.5');
  assert.equal(evalResult.strengths.length, 2);
  assert.equal(evalResult.errorCorrections.length, 1);
  assert.equal(evalResult.upgrades.length, 1);
  assert.ok(evalResult.rewrittenVersion.length > 20);

  const evalApp = createApp({
    geminiClient: mockFeedbackClient,
    examinerClient: mockExaminerClient,
    model: 'gemini-4-hydrogen',
  });
  const evalServer = http.createServer(evalApp);
  await new Promise<void>((resolve) => evalServer.listen(0, '127.0.0.1', resolve));
  const evalAddr = evalServer.address();
  assert.ok(evalAddr && typeof evalAddr === 'object');
  const evalBaseUrl = `http://127.0.0.1:${evalAddr.port}`;

  try {
    const emptyRes = await fetch(`${evalBaseUrl}/api/writing/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ draft: '   ', scoringScale: 'scale_10' }),
    });
    assert.equal(emptyRes.status, 400);

    const okRes = await fetch(`${evalBaseUrl}/api/writing/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        draft: 'Students can learning faster with phones.',
        topic: 'Smartphones in class',
        scoringScale: 'ielts_band',
      }),
    });
    assert.equal(okRes.status, 200);
    const okBody = (await okRes.json()) as {
      ok: boolean;
      data: { overallScore: { scoreValue: string }; rewrittenVersion: string };
    };
    assert.equal(okBody.ok, true);
    assert.equal(okBody.data.overallScore.scoreValue, 'Band 6.5');
    assert.ok(okBody.data.rewrittenVersion.includes('academic learning'));
  } finally {
    evalServer.close();
  }
  console.log('PASS 8: Native Examiner 5-part evaluation & /api/writing/evaluate verified.');

  console.log('\nAll 8 automated mocked tests PASSED.');
  console.log(
    'Note: Live Gemini API verification requires a valid GEMINI_API_KEY configured in the server environment.'
  );
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
