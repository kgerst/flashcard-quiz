// Parsing, grading and multiple choice. Needs only Node 18 or later.
// Run from the project folder: npm run test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
// With no document, the page part of the script is skipped and only the pure functions load.
const { parseCards, grade, makeChoices, pick } =
  new Function('document', script + '\nreturn { parseCards, grade, makeChoices, pick };')(undefined);

const parses = (name, text, expected) => test(`parse: ${name}`, () =>
  assert.deepEqual(parseCards(text).map(c => [c.q, c.a]), expected));

// Obsidian Spaced Repetition formats
parses('single line ::', '#flashcards\n\nCapital of France::Paris', [['Capital of France', 'Paris']]);
parses('reversed :::', '#flashcards\n\nEC2:::Virtual machine', [['EC2', 'Virtual machine'], ['Virtual machine', 'EC2']]);
parses('multi-line ?', 'What is\nIAM?\n?\nIdentity and [[Access|access]]\n- management',
  [['What is IAM?', 'Identity and access management']]);
parses('multi-line reversed ??', 'front\n??\nback', [['front', 'back'], ['back', 'front']]);
parses('cloze makes one card per highlight', '#flashcards\n\nLambda is ==serverless== and bills per ==request== only.',
  [['Lambda is blank and bills per request only.', 'serverless'], ['Lambda is serverless and bills per blank only.', 'request']]);
parses('ignores frontmatter, scheduling comments and plain paragraphs',
  '---\ntags: x\n---\n#flashcards/aws\n\n# Notes\nWhat is S3::Object storage\n<!--SR:!2026-12-01,3,250-->\n\nJust a paragraph.',
  [['What is S3', 'Object storage']]);

// Other markdown formats
parses('Q: and A:', '# Deck\n\n**Q:** What is X?\n**A:** It is *Y*\n- more\n\nQ2: Two?\nA2: Three',
  [['What is X?', 'It is Y more'], ['Two?', 'Three']]);
parses(':: inside a Q: card is left alone', 'Q: what does a::b do?\nA: scope', [['what does a::b do?', 'scope']]);
parses('table', '| Q | A |\n|---|---|\n| cap of France | Paris |\n| b | c |', [['cap of France', 'Paris'], ['b', 'c']]);
parses('headings', '# Deck\n## What is CQRS?\nSplit reads\n\n## Kafka?\nA log', [['What is CQRS?', 'Split reads'], ['Kafka?', 'A log']]);
parses('question line, answer under it', '**One?**\nans\n\n**Two?**\nans2', [['One?', 'ans'], ['Two?', 'ans2']]);
parses('empty file', '', []);

for (const [said, answer, right] of [
  ['paris', 'Paris', true], ['um it is Paris', 'Paris', true], ['london', 'Paris', false],
  ['it separates reads and writes', 'Separate the reads from the writes', true],
  ['five', '5', true], ['six', '5', false], ['1000', '1,000', true],
  ['it is not safe', 'safe', false], ['true', 'True', true], ['false', 'True', false],
  ['dynamo db', 'DynamoDB', true], ['use effect', 'useEffect', true],
  // 60% of four key words means three are needed.
  ['mitochondria make energy for the cell', 'mitochondria produce energy for the cell', true],
  ['energy for the cell', 'mitochondria produce energy for the cell', false],
  // Known limit: right in meaning, different words. This is what "count it" is for.
  ['powerhouse of the cell', 'mitochondria produce energy for the cell', false],
]) test(`grade: "${said}" for "${answer}" is ${right ? 'right' : 'wrong'}`, () =>
  assert.equal(grade(said, answer, 0.6), right));

const CHOICES = ['Object storage', 'Virtual machine', 'Queue', 'DNS'];
for (const [said, index] of [
  ['two', 1], ['to', 1], ['number four', 3], ['option for', 3], ['won', 0], ["it's 3", 2],
  ['a', 0], ['bee', 1], ['c', 2], ['virtual machine', 1], ['banana', -1], ['five', -1],
]) test(`pick: "${said}" is ${index < 0 ? 'not a choice' : 'choice ' + (index + 1)}`, () =>
  assert.equal(pick(said, CHOICES), index));

test('choices: four different options, always including the answer', () => {
  const deck = ['Paris', 'Rome', 'Oslo', 'Lima', 'Cairo', 'Rome'].map((a, i) => ({ q: 'q' + i, a }));
  for (let i = 0; i < 200; i++) {
    const c = makeChoices(deck[0], deck);
    assert.equal(new Set(c).size, 4);
    assert.ok(c.includes('Paris'));
  }
});
test('choices: an answer of 1 to 4 sits at its own number', () => {
  const deck = ['2', '4', '7', 'Paris', 'Rome'].map((a, i) => ({ q: 'q' + i, a }));
  for (let i = 0; i < 200; i++) assert.equal(makeChoices(deck[0], deck)[1], '2');
});
test('choices: none when no other card has a different answer', () =>
  assert.equal(makeChoices({ q: 'a', a: 'b' }, [{ q: 'a', a: 'b' }]), null));
