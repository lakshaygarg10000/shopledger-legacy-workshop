const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

test('CURRENT BEHAVIOUR: inventory.check allows qty equal to one sellable unit', () => {
  const products = [{ id: 1, name: 'A2 Gir Cow Ghee', stock: 1, reserved: 0 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects qty greater than sellable stock', () => {
  const products = [{ id: 1, name: 'A2 Gir Cow Ghee', stock: 1, reserved: 0 }];
  assert.equal(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);
});

test('CURRENT BEHAVIOUR: inventory.check counts duplicate product lines together', () => {
  const products = [{ id: 1, name: 'A2 Gir Cow Ghee', stock: 3, reserved: 1 }];
  assert.equal(inventory.check(products, [
    { id: 1, qty: 1 },
    { id: 1, qty: 2 }
  ]).ok, false);
});

test('CURRENT BEHAVIOUR: inventory.check accepts qty zero when one unit is sellable', () => {
  const products = [{ id: 1, name: 'A2 Gir Cow Ghee', stock: 1, reserved: 0 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: reserved stock is excluded and its one remaining unit can be sold', () => {
  const products = [{ id: 11, name: 'Byadgi Chilli Powder', stock: 4, reserved: 3 }];
  assert.equal(inventory.getSellableStock(products[0]), 1);
  assert.equal(inventory.check(products, [{ id: 11, qty: 1 }]).ok, true);
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores stock once and preserves reservations', () => {
  const product = {
    id: 6,
    sku: 'DRY-001',
    name: 'A2 Gir Cow Ghee 500ml',
    hsn: '0405',
    price: 450,
    stock: 5,
    reserved: 2
  };
  const item = {
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 2
  };
  const db = {
    products: [product],
    orders: [{ id: 1007, status: 'pending', paymentMode: 'cash', items: [item], total: 900 }]
  };

  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 5, reserved: 2 });
  inventory.reserve(db.products, [item]);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 3, reserved: 2 });

  const result = orders.cancel(db, 1007, 'Test cancellation');
  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'cancelled');
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 5, reserved: 2 });
  assert.equal(orders.cancel(db, 1007, 'Second cancellation').ok, false);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 5, reserved: 2 });
});
