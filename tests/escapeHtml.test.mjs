import test from 'node:test';
import assert from 'node:assert/strict';
import {escapeHtml} from '../src/lib/escapeHtml.ts';

test('print windows receive text, not markup', () => {
  assert.equal(escapeHtml('<img src=x onerror="a(\'b\')">&'),
    '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;');
  assert.equal(escapeHtml(0),'0');
  assert.equal(escapeHtml(undefined),'');
});
