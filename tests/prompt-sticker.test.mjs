import assert from 'node:assert/strict';
import { groupSystemPrompt } from '../src/qq/prompt.ts';

const prompt = groupSystemPrompt({
  persona: '你是一条鱼。',
  selfName: '大肥鱼',
  mode: 'at',
  transcript: '',
  allowVoice: false,
  allowSing: false,
  stickers: [{ file: 'umbrella.gif', tags: ['下雨', '委屈'], description: '撑白伞的紫发女孩' }],
  imageRequested: true,
});

assert.match(prompt, /不要.*描述.*表情包/, 'prompt should forbid describing the concrete sticker image');
assert.match(prompt, /不要凭.*记忆.*说.*发过.*图|不要.*编造.*表情包/, 'prompt should warn against claiming remembered pictures as stickers');
console.log('prompt-sticker: all assertions passed');
