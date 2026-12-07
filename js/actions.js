/* ==========================================================================
   actions.js — aksi bisnis bersama (buat/ubah/hapus data) + quick actions
   Setiap perubahan data memicu event "tm:data" agar halaman aktif menyegarkan tampilannya.
   ========================================================================== */
import { money, downloadFile, toCSV, fmtDate, isoDay, h, badge, avatar, icon } from './utils.js';
import { orders, products, customers, payments, categories, threads } from './data.js';
import { openForm, openDetail, openOrderDetail, confirmDialog } from './modals.js';
import { toast, pushNotification } from './notifications.js';

export const emit = (type) => document.dispatchEvent(new CustomEvent('tm:data', { detail: { type } }));
const nextOrderId = () => `#TM-${Math.max(...orders.map((o) => Number(o.id.replace(/\D/g, '')))) + 1}`;
const opts = (arr, label, value) => arr.map((x) => ({ value: value(x), label: label(x) }));

/* ---------------------------- Orders ---------------------------- */
export function newOrder() {
  openForm({
    title: 'Create new order', tone: 'coral', submitLabel: 'Create order',
    fields: [
      { name: 'customer', label: 'Customer', type: 'select', required: true, placeholder: 'Choose customer', options: opts(customers, (c) => c.name, (c) => c.id), col: 'col-md-6' },
      { name: 'payment', label: 'Payment method', type: 'select', required: true, options: payments, col: 'col-md-6' },
      { name: 'product', label: 'Product', type: 'select', required: true, placeholder: 'Choose product', options: opts(products.filter((p) => p.stock > 0), (p) => `${p.name} — ${money(p.price)}`, (p) => p.id), col: 'col-md-8' },
      { name: 'qty', label: 'Quantity', type: 'number', required: true, min: 1, max: 20, value: 1, col: 'col-md-4' },
    ],
    onSubmit: (v) => {
      const c = customers.find((x) => x.id === v.customer); const p = products.find((x) => x.id === v.product); const qty = Number(v.qty);
      const order = { id: nextOrderId(), customer: c.name, email: c.email, city: c.city, product: p.name, qty, date: new Date().toISOString(), amount: p.price * qty, payment: v.payment, status: 'Pending' };
      orders.unshift(order); p.stock = Math.max(0, p.stock - qty); p.sold += qty;
      pushNotification({ text: `New order ${order.id} from ${c.name}`, icon: 'bag-check-fill' });
      toast({ title: 'Order created', message: `${order.id} for ${c.name} is now pending.`, variant: 'success' });
      emit('orders'); emit('products');
    },
  });
}

export function setOrderStatus(id, status) {
  const o = orders.find((x) => x.id === id); if (!o) return;
  o.status = status;
  toast({ title: 'Order updated', message: `${o.id} marked as ${status.toLowerCase()}.`, variant: status === 'Cancelled' ? 'warning' : 'success' });
  emit('orders');
}
export function cancelOrder(id) {
  confirmDialog({ title: 'Cancel this order?', message: `Order ${id} will be marked as cancelled and the customer will be notified.`, confirmLabel: 'Cancel order', onConfirm: () => setOrderStatus(id, 'Cancelled') });
}
export function deleteOrder(id) {
  confirmDialog({
    title: 'Delete this order?', message: `Order ${id} will be permanently removed. This cannot be undone.`, confirmLabel: 'Delete order', iconName: 'trash3-fill',
    onConfirm: () => { const i = orders.findIndex((x) => x.id === id); if (i > -1) orders.splice(i, 1); toast({ title: 'Order deleted', message: `${id} was removed.`, variant: 'danger' }); emit('orders'); },
  });
}
export function viewOrder(id) {
  const o = orders.find((x) => x.id === id); if (!o) return;
  openOrderDetail(o, { onComplete: (x) => setOrderStatus(x.id, 'Completed'), onCancel: (x) => cancelOrder(x.id) });
}
export const ORDER_COLUMNS = [
  { key: 'id', label: 'Order ID' }, { key: 'customer', label: 'Customer' }, { key: 'product', label: 'Product' }, { key: 'qty', label: 'Qty' },
  { key: 'date', label: 'Date', csv: (r) => isoDay(r.date) }, { key: 'amount', label: 'Amount (IDR)' }, { key: 'payment', label: 'Payment' }, { key: 'status', label: 'Status' },
];
export function exportOrders(rows = orders) {
  downloadFile(`orders-${isoDay()}.csv`, toCSV(rows, ORDER_COLUMNS));
  toast({ title: 'Export ready', message: `${rows.length} orders saved as CSV.`, variant: 'success' });
}

/* ---------------------------- Products ---------------------------- */
const productFields = (p = {}) => [
  { name: 'name', label: 'Product name', required: true, minlength: 3, value: p.name || '', placeholder: 'e.g. Riso Print Tote Bag', col: 'col-md-8' },
  { name: 'category', label: 'Category', type: 'select', required: true, options: categories, value: p.category, col: 'col-md-4' },
  { name: 'price', label: 'Price (IDR)', type: 'number', required: true, min: 1000, step: 500, value: p.price ?? '', icon: 'cash-coin', col: 'col-md-4' },
  { name: 'stock', label: 'Stock', type: 'number', required: true, min: 0, value: p.stock ?? '', col: 'col-md-4' },
  { name: 'sku', label: 'SKU', required: true, pattern: 'TM-[0-9]{4}', patternMsg: 'Use the format TM-1234.', value: p.sku || `TM-${1000 + products.length * 7 + 3}`, col: 'col-md-4' },
];
export function newProduct() {
  openForm({
    title: 'Add product', tone: 'mint', submitLabel: 'Save product', fields: productFields(),
    onSubmit: (v) => {
      const icons = ['gift-fill', 'stars', 'balloon-heart-fill', 'emoji-smile-fill', 'rocket-takeoff-fill'];
      const colors = ['pink', 'yellow', 'mint', 'sky', 'coral'];
      products.unshift({ id: `P-${100 + products.length}`, sku: v.sku, name: v.name, category: v.category, price: Number(v.price), stock: Number(v.stock), min: 15, sold: 0, rating: 0, icon: icons[products.length % 5], color: colors[products.length % 5] });
      toast({ title: 'Product added', message: `${v.name} is now in your catalogue.`, variant: 'success' }); emit('products');
    },
  });
}
export function editProduct(id) {
  const p = products.find((x) => x.id === id); if (!p) return;
  openForm({ title: `Edit ${p.name}`, tone: 'sky', submitLabel: 'Update product', fields: productFields(p),
    onSubmit: (v) => { Object.assign(p, { name: v.name, category: v.category, price: Number(v.price), stock: Number(v.stock), sku: v.sku }); toast({ title: 'Product updated', message: `${p.name} was saved.`, variant: 'success' }); emit('products'); } });
}
export function deleteProduct(id) {
  const p = products.find((x) => x.id === id); if (!p) return;
  confirmDialog({ title: 'Delete product?', message: `"${p.name}" will be removed from your catalogue.`, confirmLabel: 'Delete product', iconName: 'trash3-fill',
    onConfirm: () => { products.splice(products.indexOf(p), 1); toast({ title: 'Product deleted', message: `${p.name} was removed.`, variant: 'danger' }); emit('products'); } });
}
export function restock(id) {
  const p = products.find((x) => x.id === id); if (!p) return;
  openForm({ title: `Restock ${p.name}`, tone: 'mint', submitLabel: 'Add stock',
    fields: [{ name: 'qty', label: `Units to add (current stock: ${p.stock})`, type: 'number', required: true, min: 1, max: 500, value: 25 }, { name: 'supplier', label: 'Supplier', type: 'select', options: ['Paper & Ink Co.', 'Kiln House Studio', 'Textile Collective'] }],
    onSubmit: (v) => { p.stock += Number(v.qty); toast({ title: 'Stock updated', message: `${p.name}: +${v.qty} units from ${v.supplier}.`, variant: 'success' }); emit('products'); } });
}

/* ---------------------------- Customers ---------------------------- */
export function newCustomer() {
  openForm({ title: 'Add customer', tone: 'pink', submitLabel: 'Add customer',
    fields: [
      { name: 'name', label: 'Full name', required: true, minlength: 3, icon: 'person-fill', placeholder: 'Jane Doe' },
      { name: 'email', label: 'Email address', type: 'email', required: true, icon: 'envelope-fill', placeholder: 'jane@mail.com' },
      { name: 'city', label: 'City', required: true, icon: 'geo-alt-fill', placeholder: 'Bandung' },
    ],
    onSubmit: (v) => { customers.unshift({ id: `C-${2001 + customers.length}`, name: v.name, email: v.email, city: v.city, orders: 0, spent: 0, joined: new Date().toISOString(), segment: 'New' }); toast({ title: 'Customer added', message: `${v.name} joined your community.`, variant: 'success' }); emit('customers'); } });
}
export function viewCustomer(id) {
  const c = customers.find((x) => x.id === id); if (!c) return;
  const recent = orders.filter((o) => o.customer === c.name).slice(0, 3);
  openDetail({
    title: c.name, tone: 'pink',
    rows: [['Email', c.email], ['City', c.city], ['Customer since', fmtDate(c.joined)], ['Orders', String(c.orders)], ['Lifetime spend', money(c.spent)], ['Segment', badge(c.segment)]],
    extra: h('div', { class: 'mt-3' }, h('p', { class: 'tm-eyebrow mb-2' }, 'Recent orders'),
      recent.length ? h('ul', { class: 'tm-rows' }, recent.map((o) => h('li', {}, h('div', { class: 'tm-rows__main' }, h('span', { class: 'tm-rows__title' }, `${o.id} · ${o.product}`), h('span', { class: 'tm-rows__sub' }, fmtDate(o.date))), h('strong', { class: 'tm-num' }, money(o.amount))))) : h('p', { class: 'tm-text-muted mb-0' }, 'No orders yet.')),
    actions: [{ label: 'Send message', variant: 'primary', icon: 'chat-dots', onClick: () => sendMessage(c.id) }, { label: 'Close', variant: 'outline' }],
  });
}
export function sendMessage(customerId) {
  openForm({ title: 'Send message', tone: 'sky', submitLabel: 'Send',
    fields: [
      { name: 'to', label: 'To', type: 'select', required: true, options: opts(customers, (c) => c.name, (c) => c.id), value: customerId, col: 'col-12' },
      { name: 'subject', label: 'Subject', required: true, minlength: 3, col: 'col-12' },
      { name: 'text', label: 'Message', type: 'textarea', required: true, minlength: 5, rows: 4, col: 'col-12' },
    ],
    onSubmit: (v) => {
      const c = customers.find((x) => x.id === v.to);
      threads.unshift({ id: `T-${Date.now()}`, name: c.name, subject: v.subject, unread: false, messages: [{ from: 'me', text: v.text, at: new Date().toISOString() }] });
      toast({ title: 'Message sent', message: `Your message to ${c.name} is on its way.`, variant: 'success' }); emit('messages');
    } });
}

/* ---------------------------- Quick actions (data-quick="...") ---------------------------- */
export const QUICK = {
  'new-order': newOrder, 'new-product': newProduct, 'new-customer': newCustomer, 'send-message': () => sendMessage(),
  'export-orders': () => exportOrders(),
};
export function quickAction(name) { QUICK[name]?.(); }

export { avatar, icon };
