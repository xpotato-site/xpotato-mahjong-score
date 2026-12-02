import { DEFAULT, FUS, score } from '../score.mjs';

const kiriageInput = document.getElementById('kiriage');
const kazoeInput = document.getElementById('kazoe');
const ruleHeading = document.getElementById('selected-rules');
const points = new Intl.NumberFormat('ja-JP');
const updates = [];
const modes = [];

function addHeading(row, scope, text) {
  const heading = document.createElement('th');
  heading.scope = scope;
  heading.textContent = text;
  row.append(heading);
  return heading;
}

function prepareTable(table, labels) {
  const header = table.createTHead().insertRow();
  for (const label of labels) addHeading(header, 'col', label);
  return table.createTBody();
}

function addDetail(heading, text = '') {
  const detail = document.createElement('span');
  detail.className = 'detail';
  detail.textContent = text;
  heading.append(' ', detail);
  return detail;
}

function addPayment(row, mode, hand, { allowDash = false, tierLabel } = {}) {
  const cell = row.insertCell();
  cell.dataset.seat = mode.seat;
  cell.dataset.win = mode.win;
  cell.dataset.han = String(hand.han);
  const amount = document.createTextNode('');
  cell.append(amount);
  const childTsumo = mode.seat === 'child' && mode.win === 'tsumo';
  const parentShare = childTsumo ? document.createElement('span') : null;
  if (parentShare) {
    parentShare.className = 'parent-share';
    cell.append(parentShare);
  }

  updates.push(rules => {
    let result;
    try {
      result = score({ ...rules, ...hand, seat: mode.seat, win: mode.win, honba: 0, sticks: 0, yakuman: 0 });
    } catch (error) {
      if (!allowDash || !(error instanceof RangeError)) throw error;
      amount.data = '—';
      if (parentShare) parentShare.textContent = '';
      return;
    }
    if (tierLabel) tierLabel.textContent = result.tier;
    if (parentShare) {
      const child = result.rows.find(payment => payment.payer === '子');
      const parent = result.rows.find(payment => payment.payer === '親');
      amount.data = points.format(child.per);
      parentShare.textContent = '/' + points.format(parent.per);
    } else {
      amount.data = points.format(result.rows[0].per);
    }
  });
}

const lowHan = [1, 2, 3, 4];
for (const table of document.querySelectorAll('.matrix-grid table')) {
  const { seat, win } = table.dataset;
  const mode = { seat, win, label: table.caption.querySelector('strong').textContent };
  modes.push(mode);
  const body = prepareTable(table, ['符', ...lowHan.map(han => han + '翻')]);
  for (const fu of FUS) {
    const row = body.insertRow();
    row.dataset.fu = String(fu);
    addHeading(row, 'row', fu + '符');
    for (const han of lowHan) addPayment(row, mode, { fu, han }, { allowDash: true });
  }
}

const modeLabels = modes.map(mode => mode.label);
const limitsBody = prepareTable(document.getElementById('limits'), ['翻数・区分', ...modeLabels]);
const bands = [[5, '5翻'], [6, '6〜7翻'], [8, '8〜10翻'], [11, '11〜12翻'], [13, '13翻以上']];
for (const [han, label] of bands) {
  const row = limitsBody.insertRow();
  row.dataset.han = String(han);
  const tierLabel = addDetail(addHeading(row, 'row', label));
  for (const mode of modes) {
    addPayment(row, mode, { han }, { tierLabel: mode === modes[0] ? tierLabel : undefined });
  }
}

const comparisonBody = prepareTable(document.getElementById('kiriage-comparison'), ['条件', ...modeLabels]);
for (const [fu, han] of [[30, 4], [60, 3]]) {
  for (const kiriage of [true, false]) {
    const row = comparisonBody.insertRow();
    row.dataset.fu = String(fu);
    row.dataset.han = String(han);
    row.dataset.kiriage = String(kiriage);
    addDetail(addHeading(row, 'row', fu + '符' + han + '翻'), kiriage ? 'ON' : 'OFF');
    for (const mode of modes) addPayment(row, mode, { fu, han, kiriage });
  }
}

function render() {
  const rules = { kiriage: kiriageInput.checked, kazoe: kazoeInput.checked };
  for (const update of updates) update(rules);
  ruleHeading.textContent = '切り上げ満貫 ' + (rules.kiriage ? 'ON' : 'OFF') + '　数え役満 ' + (rules.kazoe ? 'ON' : 'OFF');
  document.getElementById('screen-rules').textContent = ruleHeading.textContent;
}

kiriageInput.checked = DEFAULT.kiriage;
kazoeInput.checked = DEFAULT.kazoe;
render();
kiriageInput.addEventListener('change', render);
kazoeInput.addEventListener('change', render);
document.getElementById('print-sheet').addEventListener('click', () => window.print());
for (const link of document.querySelectorAll('.table-index a')) {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // Let the native fragment jump finish before focusing and aligning the caption.
    requestAnimationFrame(() => {
      if (event.defaultPrevented || location.hash !== link.hash) return;
      const caption = document.getElementById(link.hash.slice(1)).caption;
      caption.focus({ preventScroll: true });
      caption.scrollIntoView({ block: 'start' });
    });
  });
}
document.getElementById('sheet').hidden = false;
document.getElementById('settings').hidden = false;
