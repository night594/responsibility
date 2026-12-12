import { GoogleGenAI, Type } from '@google/genai';
import type { ExaminerEvaluation, ScoringScale } from '../shared/types.ts';
import { CoachApiError, classifyUpstreamError, type GeminiClientLike } from './coachService.ts';

export interface EvaluateWritingBody {
  draft: string;
  topic?: string;
  scoringScale: ScoringScale;
  isRevision?: boolean;
  previousDraft?: string;
}

const SCALE_LABELS: Record<ScoringScale, string> = {
  scale_10: 'Thang điểm 10 (0 - 10)',
  ielts_band: 'IELTS Band Score (0.0 - 9.0)',
  cefr_level: 'Trình độ CEFR (A1 - C2)',
};

const EXAMINER_SYSTEM_INSTRUCTION = `Bạn là một giáo viên tiếng Anh bản xứ giàu kinh nghiệm và giám khảo chấm thi IELTS/TOEFL.
Nhiệm vụ của bạn là chấm điểm và nhận xét chi tiết bài viết tiếng Anh của học viên theo đúng 5 yêu cầu sau bằng tiếng Việt rõ ràng, dễ hiểu (giữ nguyên các câu trích dẫn, cụm từ và bài viết lại bằng tiếng Anh):

1. Chấm điểm tổng quan: Đánh giá bài viết theo đúng thang điểm người dùng yêu cầu và nhận xét ngắn gọn về mức độ hoàn thành yêu cầu đề bài.
2. Điểm làm tốt: Chỉ ra những câu, cấu trúc ngữ pháp, hoặc từ vựng hay mà học viên đã sử dụng hiệu quả trong bài.
3. Lỗi sai & Cách sửa chi tiết: Liệt kê tất cả các lỗi về ngữ pháp, chính tả, dấu câu, và cách dùng từ chưa tự nhiên (collocations). Trình bày rõ ràng từng lỗi theo cấu trúc: Câu gốc -> Câu đã sửa -> Giải thích ngắn gọn lý do sai.
4. Gợi ý nâng cấp (Paraphrasing): Đề xuất các từ vựng hoặc cấu trúc câu nâng cao hơn để bài viết nghe tự nhiên, học thuật/chuyên nghiệp hơn.
5. Viết lại bài hoàn chỉnh: Cung cấp một phiên bản viết lại hoàn chỉnh của bài viết này ở mức độ tốt hơn (tự nhiên, mạch lạc, học thuật) nhưng vẫn giữ nguyên ý tưởng gốc của học viên.

Lưu ý:
- Chỉ đánh giá nội dung bài viết thực tế của học viên. Không bịa thêm chi tiết không có trong ý tưởng gốc.
- Trả về JSON hợp lệ theo schema quy định.`;

const EXAMINER_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    overallScore: {
      type: Type.OBJECT,
      properties: {
        scaleLabel: { type: Type.STRING },
        scoreValue: { type: Type.STRING },
        taskCompletionComment: { type: Type.STRING },
      },
      required: ['scaleLabel', 'scoreValue', 'taskCompletionComment'],
    },
    strengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    errorCorrections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          originalSentence: { type: Type.STRING },
          correctedSentence: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ['originalSentence', 'correctedSentence', 'explanation'],
      },
    },
    upgrades: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          original: { type: Type.STRING },
          upgraded: { type: Type.STRING },
          note: { type: Type.STRING },
        },
        required: ['original', 'upgraded', 'note'],
      },
    },
    rewrittenVersion: {
      type: Type.STRING,
    },
  },
  required: [
    'overallScore',
    'strengths',
    'errorCorrections',
    'upgrades',
    'rewrittenVersion',
  ],
};

export function createLiveExaminerClient(apiKey: string): GeminiClientLike {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  return {
    async generateCoachJson({ model, systemInstruction, contents, timeoutMs = 40000 }) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: EXAMINER_RESPONSE_SCHEMA,
          },
        });
        return (response.text ?? '').trim();
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

export async function evaluateWritingSubmission(
  body: EvaluateWritingBody,
  client: GeminiClientLike,
  model: string
): Promise<ExaminerEvaluation> {
  if (!body || typeof body !== 'object') {
    throw new CoachApiError(400, 'INVALID_REQUEST', 'Request body must be a JSON object.');
  }
  if (typeof body.draft !== 'string' || !body.draft.trim()) {
    throw new CoachApiError(400, 'EMPTY_DRAFT', 'Vui lòng viết bài trước khi bấm nộp bài.');
  }

  const scale: ScoringScale =
    body.scoringScale === 'ielts_band' || body.scoringScale === 'cefr_level'
      ? body.scoringScale
      : 'scale_10';

  const scaleLabel = SCALE_LABELS[scale];

  const promptParts = [
    `THANG ĐIỂM YÊU CẦU: ${scaleLabel}`,
    `CHỦ ĐỀ / ĐỀ BÀI: ${body.topic?.trim() ? body.topic.trim() : 'Học viên tự chọn chủ đề trong đoạn văn.'}`,
    body.isRevision && body.previousDraft
      ? `PHIÊN BẢN NHÁP TRƯỚC ĐÓ:\n"""\n${body.previousDraft.trim()}\n"""`
      : null,
    `BÀI VIẾT TIẾNG ANH CỦA TÔI:\n"""\n${body.draft.trim()}\n"""`,
    `Hãy chấm điểm theo đúng thang điểm "${scaleLabel}" và nhận xét chi tiết đủ 5 mục theo đúng schema JSON.`,
  ].filter(Boolean);

  let rawText: string;
  try {
    rawText = await client.generateCoachJson({
      model,
      systemInstruction: EXAMINER_SYSTEM_INSTRUCTION,
      contents: promptParts.join('\n\n'),
    });
  } catch (err) {
    throw classifyUpstreamError(err);
  }

  if (!rawText) {
    throw new CoachApiError(
      502,
      'EMPTY_RESPONSE',
      'Giám khảo AI chưa trả về kết quả. Vui lòng thử lại.'
    );
  }

  let parsed: Partial<ExaminerEvaluation>;
  try {
    parsed = JSON.parse(rawText) as Partial<ExaminerEvaluation>;
  } catch {
    throw new CoachApiError(
      502,
      'INVALID_FORMAT',
      'Định dạng phản hồi không hợp lệ. Vui lòng thử lại.'
    );
  }

  return {
    scale,
    overallScore: {
      scaleLabel: parsed.overallScore?.scaleLabel?.trim() || scaleLabel,
      scoreValue: parsed.overallScore?.scoreValue?.trim() || 'Chưa xác định',
      taskCompletionComment:
        parsed.overallScore?.taskCompletionComment?.trim() ||
        'Đã hoàn thành nội dung cơ bản của bài viết.',
    },
    strengths: Array.isArray(parsed.strengths)
      ? parsed.strengths.map((s) => String(s).trim()).filter(Boolean)
      : [],
    errorCorrections: Array.isArray(parsed.errorCorrections)
      ? parsed.errorCorrections
          .filter((item) => item && (item.originalSentence || item.correctedSentence))
          .map((item) => ({
            originalSentence: String(item.originalSentence || '').trim(),
            correctedSentence: String(item.correctedSentence || '').trim(),
            explanation: String(item.explanation || '').trim(),
          }))
      : [],
    upgrades: Array.isArray(parsed.upgrades)
      ? parsed.upgrades
          .filter((item) => item && (item.original || item.upgraded))
          .map((item) => ({
            original: String(item.original || '').trim(),
            upgraded: String(item.upgraded || '').trim(),
            note: String(item.note || '').trim(),
          }))
      : [],
    rewrittenVersion: String(parsed.rewrittenVersion || '').trim(),
  };
}
