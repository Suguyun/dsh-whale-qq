/**
 * 表情包选择回归测试：
 * - 权重 > 0 的仓库里，已入库但尚未分类的图也能被自动发送
 * - 暂存仓库（inbox，权重 0）里的图不会被自动发送
 * - 自拍这类需要关键词匹配的请求，匹配不到时不能随便拿一张图顶替
 */
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStickerHub } from '../src/qq/stickers.ts';

const repo = (id, name, weight, saveTarget, now) => ({
  id, name, weight, saveTarget, enabled: true, maxItems: 500, maxMB: 100, autoAnalyze: false, createdAt: now,
});
const item = (file, repoId, description, tags, now, status = 'approved') => ({
  file, repoId, addedAt: now, tags, description, used: 0, status,
});

const makeHub = (items) => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-sticker-'));
  const now = Date.now();
  const reposDir = join(root, 'stickers', 'repos');
  for (const entry of items) {
    mkdirSync(join(reposDir, entry.repoId), { recursive: true });
    writeFileSync(join(reposDir, entry.repoId, entry.file), 'x');
  }
  writeFileSync(
    join(root, 'stickers.json'),
    JSON.stringify({
      version: 2,
      repos: [repo('inbox', '新图暂存', 0, true, now), repo('common', '常用表情包', 100, false, now)],
      items: Object.fromEntries(items.map((entry) => [entry.file, entry])),
    }),
  );
  const hub = createStickerHub(root, {
    saveEnabled: () => true,
    filter: () => 'smart',
    saveRepo: () => 'inbox',
    analyzeOnSave: () => false,
    maxItems: () => 300,
    maxMB: () => 200,
    analyze: async () => undefined,
    log: () => {},
  });
  return { root, reposDir, hub };
};

const cases = [];
try {
  const now = Date.now();
  // 1) 只有一张“未分类”的已批准图：它应该能被自动发送；inbox 里的不能。
  const plain = makeHub([
    item('plain.png', 'common', '未分类', ['未分类'], now),
    item('staged.png', 'inbox', '未分类', ['未分类'], now, 'inbox'),
  ]);
  cases.push(plain.root);
  assert.equal(plain.hub.select(), join(plain.reposDir, 'common', 'plain.png'), '权重 > 0 仓库中未分类的已批准图应可发送');

  // 2) 严格关键词匹配：自拍请求只认带“自拍/尾巴”标签的图，匹配不到返回 undefined。
  const selfie = makeHub([
    item('selfie.png', 'common', '鲸鱼娘自拍', ['自拍'], now),
    item('plain.png', 'common', '未分类', ['未分类'], now),
  ]);
  cases.push(selfie.root);
  assert.equal(selfie.hub.select('尾巴 自拍', true), join(selfie.reposDir, 'common', 'selfie.png'));
  assert.equal(selfie.hub.select('绝对不匹配的关键词', true), undefined, '严格匹配不到时不应乱发');

  console.log('stickers.test.mjs: 全部通过');
} finally {
  for (const root of cases) rmSync(root, { recursive: true, force: true });
}
