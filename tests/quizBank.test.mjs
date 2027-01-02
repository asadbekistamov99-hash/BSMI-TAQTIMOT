import assert from 'node:assert/strict';
import test from 'node:test';
import {getCuratedQuizzesForTopic as get, ALL_CURATED_QUIZZES} from '../server/content/topicQuizzesData.ts';

test('unknown lessons stay empty instead of borrowing another exam', () => {
  for (const semester of [1,2,3]) {
    assert.deepEqual(get({semester,title:'Unknown'}),[]);
    assert.deepEqual(get({semester,order:999}),[]);
  }
});
test('both identifiers use the instructor PDF bank', () => {
  for (const order of [10,110]) {
    const bank = get({semester:3, order});
    assert.equal(bank.length,21);
    assert.ok(bank.every(q => q.options[q.correctAnswerIndex]));
  }
});
test('50 or more questions pass through with explanations and unique ids', () => {
  const topic = ALL_CURATED_QUIZZES[0];
  const original = topic.quizzes;
  try {
    topic.quizzes = [...original,...original];
    const questions = get({semester:1,order:1});
    assert.equal(questions.length,60);
    assert.equal(new Set(questions.map(q=>q.id)).size,60);
    assert.ok(questions.every(q=>q.explanation));
  } finally { topic.quizzes = original; }
});
