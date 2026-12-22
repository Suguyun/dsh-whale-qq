/**
 * 主人配置的回归测试：
 * - 只能有一个主人，且格式必须是单个 5~12 位数字 QQ（或留空）
 * - 留空即无主人，不能把群主/管理员隐式当成主人
 * - 主人显示名可配置，并用于默认/自定义主人优先级提示词
 */
import assert from 'node:assert/strict';
import * as config from '../src/qq/config.ts';
import { DEFAULT_OWNER_PRIORITY, groupSystemPrompt } from '../src/qq/prompt.ts';

const { defaultConfig, normalizeConfig } = config;

// ── 1. 默认值 ──
const base = defaultConfig();
assert.equal(base.ownerQq, '');
assert.equal(base.ownerName, '主人', '主人显示名默认应为「主人」');

// ── 2. 单个主人 QQ：合法、去空格、留空 ──
assert.equal(normalizeConfig({ ownerQq: '12345678' }).ownerQq, '12345678');
assert.equal(normalizeConfig({ ownerQq: ' 12345678 ' }).ownerQq, '12345678');
assert.equal(normalizeConfig({ ownerQq: '' }).ownerQq, '');
assert.equal(normalizeConfig({}).ownerQq, '');

// ── 3. 不允许多个主人或非法 QQ ──
for (const bad of ['12345678,87654321', '12345678 87654321', '12345678/87654321', 'abc', '1234', '1234567890123']) {
  assert.throws(() => normalizeConfig({ ownerQq: bad }), /ownerQq/, `非法主人 QQ 应被拒绝：${bad}`);
}

// ── 4. 主人显示名：可配置、空白回落默认 ──
assert.equal(normalizeConfig({ ownerName: '小满' }).ownerName, '小满');
assert.equal(normalizeConfig({ ownerName: ' 小满 ' }).ownerName, '小满');
assert.equal(normalizeConfig({ ownerName: '' }).ownerName, '主人');
assert.equal(normalizeConfig({ ownerName: '   ' }).ownerName, '主人');
assert.equal(normalizeConfig({}).ownerName, '主人');

// ── 5. 主人判定只认配置里的 ownerQq，留空不会产生隐式主人 ──
assert.equal(typeof config.isConfiguredOwner, 'function', '应导出纯函数 isConfiguredOwner');
assert.equal(config.isConfiguredOwner('', '12345678'), false, '未配置主人时谁都不是主人');
assert.equal(config.isConfiguredOwner('12345678', '12345678'), true);
assert.equal(config.isConfiguredOwner(' 12345678 ', '12345678'), true);
assert.equal(config.isConfiguredOwner('12345678', '87654321'), false);
assert.equal(config.isConfiguredOwner('12345678', ''), false);

// ── 6. 提示词：自定义显示名要替换 {{ownerName}} 和 {{ownerQq}} ──
const defaultPrompt = groupSystemPrompt({
  persona: '',
  selfName: '大肥鱼',
  mode: 'at',
  transcript: '',
  allowVoice: false,
  allowSing: false,
  ownerQq: '12345678',
  ownerName: '小满',
});
assert.ok(defaultPrompt.includes('小满（QQ 12345678）是唯一主人'), '默认主人提示应使用配置的显示名');
assert.ok(!defaultPrompt.includes('{{ownerName}}'));
assert.ok(!defaultPrompt.includes('{{ownerQq}}'));

const missingName = groupSystemPrompt({
  persona: '',
  selfName: '大肥鱼',
  mode: 'at',
  transcript: '',
  allowVoice: false,
  allowSing: false,
  ownerQq: '12345678',
});
assert.ok(missingName.includes('主人（QQ 12345678）是唯一主人'), '未传入显示名时应回落「主人」');

const customPrompt = groupSystemPrompt({
  persona: '',
  selfName: '大肥鱼',
  mode: 'at',
  transcript: '',
  allowVoice: false,
  allowSing: false,
  ownerQq: '12345678',
  ownerName: '小满',
  ownerPriorityPrompt: '{{ownerName}}（{{ownerQq}}）是唯一主人；别叫错名字。',
});
assert.ok(customPrompt.includes('小满（12345678）是唯一主人；别叫错名字。'), '自定义提示也要替换两个占位符');
assert.ok(!customPrompt.includes('{{ownerName}}'));
assert.ok(!customPrompt.includes('{{ownerQq}}'));

const noOwner = groupSystemPrompt({
  persona: '',
  selfName: '大肥鱼',
  mode: 'at',
  transcript: '',
  allowVoice: false,
  allowSing: false,
});
assert.ok(!noOwner.includes(DEFAULT_OWNER_PRIORITY.split('\n')[0]?.replace('{{ownerName}}', '主人').replace('{{ownerQq}}', '') ?? '__never__'));

console.log('owner.test.mjs: 全部通过');
