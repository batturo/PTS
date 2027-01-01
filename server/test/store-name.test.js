import { test } from 'node:test';
import assert from 'node:assert/strict';
import { storeName } from '../scripts/store-name.mjs';

test('only the production site uses the live data store', () => {
  assert.equal(storeName({ CONTEXT: 'production', BRANCH: 'main' }), 'school-erp');
  assert.equal(storeName({}), 'school-erp');
  assert.equal(storeName({ CONTEXT: 'deploy-preview', REVIEW_ID: '2', BRANCH: 'x' }), 'school-erp-deploy-preview-2');
  assert.equal(storeName({ CONTEXT: 'branch-deploy', BRANCH: 'claude/My_Branch' }), 'school-erp-branch-deploy-claude-my-branch');
  for (const CONTEXT of ['deploy-preview', 'branch-deploy', 'staging']) assert.notEqual(storeName({ CONTEXT }), 'school-erp');
});
