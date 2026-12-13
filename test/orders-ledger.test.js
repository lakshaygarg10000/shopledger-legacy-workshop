const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

const orderRows = [
  { id: 1001, date: '28/12/2021' },
  { id: 1002, date: '05/01/2022' },
  { id: 1003, date: '14/01/2022' },
  { id: 1004, date: '30/01/2022' },
  { id: 1005, date: '02/02/2022' },
  { id: 1006, date: '18/02/2022' },
  { id: 1007, date: '04/03/2022' },
  { id: 1008, date: '15/03/2022' }
];

function settlementDb() {
  return {
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200
    }],
    nextSettlementId: 501,
    settlements: []
  };
}

test('orders.list sorts DD/MM/YYYY records newest first by real date', () => {
  const result = orders.list({ orders: orderRows });
  assert.deepEqual(result.map(order => order.id), [1008, 1007, 1006, 1005, 1004, 1003, 1002, 1001]);
});

test('orders.list filters from an ISO date-picker lower bound', () => {
  const result = orders.list({ orders: orderRows }, { from: '2022-03-01' });
  assert.deepEqual(result.map(order => order.id), [1008, 1007]);
});

test('orders.list filters to an ISO date-picker upper bound inclusively', () => {
  const result = orders.list({ orders: orderRows }, { to: '2022-03-15' });
  assert.deepEqual(result.map(order => order.id), [1008, 1007, 1006, 1005, 1004, 1003, 1002, 1001]);
});

test('orders.list filters an inclusive ISO March range', () => {
  const result = orders.list({ orders: orderRows }, { from: '2022-03-01', to: '2022-03-15' });
  assert.deepEqual(result.map(order => order.id), [1008, 1007]);
});

test('normalizeDateKey returns sortable ISO keys for both stored and picker dates', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('28/12/2021'), '2021-12-28');
});

test('CURRENT BEHAVIOUR: numeric settlement amount updates Meera to ₹732.01 due', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 1, 500);
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('string settlement amount is converted before updating the ledger', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero settlement is rejected without updating customer', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 1, 0);
  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: negative settlement is rejected without updating customer', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 1, -500);
  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.settlements.length, 0);
});

test('non-numeric settlement string is rejected without changing the ledger', () => {
  const db = settlementDb();
  const result = ledger.recordSettlement(db, 1, 'nope');
  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, undefined);
  assert.equal(db.settlements.length, 0);
});
