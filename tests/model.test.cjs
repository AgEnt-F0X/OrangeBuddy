'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const api = () => require('../extension/notebook.js');
const today = '2026-12-31';
const tomorrow = '2027-01-01';
const question = (status, prompt = 'What is eight divided by two?') => ({
  prompt, status, topic: 'Arithmetic', level: 2, choices: ['4', '5'], answer: '4'
});

test('AC1-distinct', () => {
  const {save, count} = api();
  const book = {};
  assert.equal(count(book, today), 0);
  const first = save(book, question('wrong'), today);
  assert.ok(first.id != null);
  assert.equal(first.completed, today);
  const same = save(book, question('wrong', '  What is\neight  divided\tby two? '), today);
  assert.equal(same.id, first.id);
  assert.equal(count(book, today), 1);
  const next = save(book, question('correct', 'What is two plus two?'), today);
  assert.notEqual(next.id, first.id);
  assert.equal(count(book, today), 2);
  const loaded = JSON.parse(JSON.stringify(book));
  assert.equal(save(loaded, question('wrong'), tomorrow).completed, today);
  assert.equal(count(loaded, tomorrow), 0);
  assert.equal(count(loaded, today), 2);
});

test('AC1-status-overlap', () => {
  const {save, count} = api();
  for (const initial of ['skipped', 'saved']) {
    const book = {};
    const record = save(book, question(initial), today);
    assert.equal(record.status, initial);
    assert.equal(count(book, today), 0);
    const confirmed = save(book, question('answered'), tomorrow);
    assert.equal(confirmed.id, record.id);
    assert.equal(confirmed.completed, tomorrow);
    assert.equal(count(book, today), 0);
    for (const status of ['wrong', 'correct', 'answered']) {
      assert.equal(save(book, question(status), tomorrow).id, record.id);
      assert.equal(count(book, tomorrow), 1);
    }
    save(book, question(initial), '2027-01-02');
    assert.equal(count(book, tomorrow), 1);
    assert.equal(count(book, '2027-01-02'), 0);
  }
});

test('AC2-fields', () => {
  const {save} = api();
  const book = {};
  for (const level of [0, 1, 2, 3, 4]) {
    const entry = {...question('wrong', 'Solve for X if X + ' + level + ' = ' + (4 + level)), level};
    const expected = JSON.parse(JSON.stringify(entry));
    const record = save(book, entry, today);
    for (const key of Object.keys(expected)) assert.deepEqual(record[key], expected[key], key);
  }
});

test('AC2-empty-prompt', () => {
  const {save, count} = api();
  const book = {};
  save(book, question('correct'), today);
  for (const prompt of ['', '   \t\n', null]) {
    const before = JSON.stringify(book);
    try {
      save(book, question('wrong', prompt), today);
    } catch (err) {
      assert.match(err.message, /prompt|question|empty|invalid/i);
    }
    assert.equal(JSON.stringify(book), before);
    assert.equal(count(book, today), 1);
  }
});

test('AC3-independent-rating', () => {
  const {save, count, rate} = api();
  for (const status of ['saved', 'wrong']) {
    const schedules = [];
    const seed = {};
    const record = save(seed, question(status), today);
    const before = JSON.stringify(seed);
    const fields = ['id', 'prompt', 'status', 'topic', 'level', 'choices', 'answer', 'completed'];
    const content = r => JSON.stringify(fields.map(key => r[key]));
    function findRecord(value) {
      if (!value || typeof value !== 'object') return;
      if (value.id === record.id && value.prompt) return value;
      return Object.values(value).map(findRecord).find(Boolean);
    }
    for (const remembered of [false, true]) {
      const book = JSON.parse(before);
      rate(book, record.id, remembered, tomorrow);
      assert.notEqual(JSON.stringify(book), before);
      const loaded = JSON.parse(JSON.stringify(book));
      assert.equal(content(findRecord(loaded)), content(record));
      assert.equal(count(loaded, today), status === 'wrong' ? 1 : 0);
      assert.equal(count(loaded, tomorrow), 0);
      schedules.push(loaded);
    }
    assert.notDeepEqual(schedules[0], schedules[1]);
  }
});

test('Topic review updates saved cards without erasing corrections or guessing a position',()=>{
  const {save}=api(),book={};
  const item={...question('saved'),source:'topic',auto:true,answer:''};
  const first=save(book,item,today);
  const old=save(book,{...first,notes:'keep this'},today);
  save(book,{...item,answer:'4',choices:[],status:'skipped'},tomorrow);
  assert.equal(book[first.id].answer,'4');
  assert.equal(book[first.id].notes,'keep this');
  assert.equal(book[first.id].completed,null);
  save(book,{...item,answer:'5',status:'correct'},tomorrow);
  assert.equal(book[old.id].answer,'4');
  assert.equal(Object.keys(book).length,1);
  const second=save(book,{...item,prompt:'Which is greater?'},today);
  save(book,{...item,prompt:second.prompt,choices:[],answer:'Option 1'},tomorrow);
  assert.equal(book[second.id].answer,'');
  save(book,{...item,prompt:second.prompt,choices:['1','2'],answer:'2'},tomorrow);
  assert.equal(book[second.id].answer,'');
});
