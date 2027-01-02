import type { Quiz, Topic } from '../types';
import type { TheoryQuestion } from '../data/controlQuestions';
import { auth } from './firebase';

export interface LessonContent {
  theory: Topic['theory'];
  videos?: Topic['videos'];
  references?: Topic['references'];
  theoryQuestions: TheoryQuestion[];
  quizzes: Quiz[];
}

// The server checks the subscription (or the admin session cookie) on every request.
async function load<T>(path: string): Promise<T> {
  await auth.authStateReady();
  const token = await auth.currentUser?.getIdToken();
  const response = await fetch('/api/' + path, {
    headers: token ? { Authorization: 'Bearer ' + token } : {}, cache: 'no-store'
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || 'Dars materiallari yuklanmadi. Internetni tekshirib, qayta urinib ko‘ring.');
  return data;
}

export const loadLesson = (semester: number, order: number) =>
  load<LessonContent>(`content/${semester}/lesson/${order}`);

export const loadSemesterQuizzes = (semester: number) =>
  load<{ order: number; quizzes: Quiz[] }[]>(`content/${semester}/quizzes`);

/** Full built-in lessons, for the admin panel only. */
export const loadAllLessons = () =>
  allLessons ??= load<Topic[]>('admin/content').catch(err => { allLessons = undefined; throw err; });
let allLessons: Promise<Topic[]> | undefined;

/** Keeps the admin's own text from the database; fills only what the database lacks. */
export function withLesson(topic: Topic, lesson: LessonContent | null): Topic {
  if (!lesson?.theory.uz) return topic;
  return {
    ...topic,
    theory: !topic.theory?.uz || topic.theory.uz.length < 150 ? lesson.theory : topic.theory,
    videos: topic.videos ?? lesson.videos,
    references: topic.references ?? lesson.references
  };
}
