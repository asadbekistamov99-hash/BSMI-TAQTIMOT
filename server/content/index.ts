// Paid lesson content. Only server code, scripts and tests may import this folder:
// anything imported from src/ ends up in the public JavaScript files.
import { SEMESTER_1_DETAILED_TOPICS } from './semester1TopicsData.js';
import { SEMESTER_2_DETAILED_TOPICS } from './semester2TopicsData.js';
import { SEMESTER_3_DETAILED_TOPICS } from './semester3TopicsData.js';
import { getCuratedQuizzesForTopic } from './topicQuizzesData.js';
import { curatedTheoryQuestions } from './topicTheoryQuestionsData.js';
import type { Quiz, Topic } from '../../src/types.js';
import type { LessonContent } from '../../src/lib/paidContent.js';

export const ALL_TOPICS: Topic[] = [
  ...SEMESTER_1_DETAILED_TOPICS, ...SEMESTER_2_DETAILED_TOPICS, ...SEMESTER_3_DETAILED_TOPICS
];

/** What a visitor without a subscription may know about a lesson. */
export function outline({ id, semester, order, hours, title, defaultModelId, latinTerms }: Topic) {
  return { id, semester, order, hours, title, defaultModelId, latinTerms };
}

export function lesson(semester: number, order: number): LessonContent {
  const topic = ALL_TOPICS.find(t => t.semester === semester && t.order === order);
  if (!topic) return { theory: {}, theoryQuestions: [], quizzes: [] };
  return {
    theory: topic.theory, videos: topic.videos, references: topic.references,
    theoryQuestions: curatedTheoryQuestions(semester, order, topic.title.uz),
    quizzes: getCuratedQuizzesForTopic(topic)
  };
}

export function semesterQuizzes(semester: number): { order: number; quizzes: Quiz[] }[] {
  return ALL_TOPICS.filter(t => t.semester === semester)
    .map(t => ({ order: t.order, quizzes: getCuratedQuizzesForTopic(t) }));
}
