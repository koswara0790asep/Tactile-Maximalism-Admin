/* data.js — dummy data realistis (deterministik, memakai PRNG ber-seed agar tampilan stabil). */
(() => {
  'use strict';
  const TM = (window.TM = window.TM || {});
  const { toISODate, pad } = TM.utils;

  const mulberry = (seed) => () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rand = mulberry(20261204);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return toISODate(d); };

  const statusMap = {
    completed: { label: 'Selesai', cls: 'success', icon: 'bi-check-circle-fill' },
    shipped: { label: 'Dikirim', cls: 'info', icon: 'bi-truck' },
    processing: { label: 'Diproses', cls: 'warning', icon: 'bi-arrow-repeat' },
    pending: { label: 'Menunggu', cls: 'neutral', icon: 'bi-hourglass-split' },
    cancelled: { label: 'Dibatalkan', cls: 'danger', icon: 'bi-x-circle-fill' },
  };

  const colors = ['butter', 'mint', 'pink', 'sky', 'coral'];

  const categories = ['Alat Tulis', 'Fashion', 'Dekorasi', 'Aksesori', 'Rumah Tangga'];

  const products = [
    { id: 'P-001', name: 'Notebook Riso A5', category: 'Alat Tulis', price: 68000, stock: 142, min: 40, sold: 1284, rating: 4.9, color: 'butter', icon: 'bi-journal-bookmark-fill', badge: 'Terlaris' },
    { id: 'P-002', name: 'Tote Bag Canvas Doodle', category: 'Fashion', price: 129000, stock: 36, min: 40, sold: 962, rating: 4.8, color: 'pink', icon: 'bi-bag-heart-fill', badge: 'Baru' },
    { id: 'P-003', name: 'Sticker Pack Starburst', category: 'Alat Tulis', price: 35000, stock: 410, min: 100, sold: 2310, rating: 4.9, color: 'mint', icon: 'bi-stars', badge: '' },
    { id: 'P-004', name: 'Enamel Pin Set (5 pcs)', category: 'Aksesori', price: 98000, stock: 18, min: 30, sold: 744, rating: 4.7, color: 'sky', icon: 'bi-pin-angle-fill', badge: '' },
    { id: 'P-005', name: 'Poster Risograph A3', category: 'Dekorasi', price: 145000, stock: 64, min: 25, sold: 538, rating: 4.8, color: 'coral', icon: 'bi-image-fill', badge: '' },
    { id: 'P-006', name: 'Mug Keramik Tactile', category: 'Rumah Tangga', price: 89000, stock: 7, min: 20, sold: 689, rating: 4.6, color: 'butter', icon: 'bi-cup-hot-fill', badge: 'Stok tipis' },
    { id: 'P-007', name: 'Washi Tape Pastel (6 roll)', category: 'Alat Tulis', price: 52000, stock: 230, min: 60, sold: 1470, rating: 4.9, color: 'pink', icon: 'bi-tape-fill', badge: '' },
    { id: 'P-008', name: 'Pen Gel Pastel Set', category: 'Alat Tulis', price: 47000, stock: 12, min: 50, sold: 1190, rating: 4.7, color: 'mint', icon: 'bi-pen-fill', badge: 'Stok tipis' },
    { id: 'P-009', name: 'Desk Mat Playful', category: 'Dekorasi', price: 215000, stock: 41, min: 15, sold: 322, rating: 4.8, color: 'sky', icon: 'bi-grid-3x3-gap-fill', badge: '' },
    { id: 'P-010', name: 'Zine Collection Vol. 3', category: 'Alat Tulis', price: 78000, stock: 0, min: 20, sold: 415, rating: 4.9, color: 'coral', icon: 'bi-book-fill', badge: 'Habis' },
    { id: 'P-011', name: 'Phone Case Blob', category: 'Aksesori', price: 119000, stock: 88, min: 30, sold: 603, rating: 4.5, color: 'pink', icon: 'bi-phone-fill', badge: '' },
    { id: 'P-012', name: 'Tumbler Stainless 500ml', category: 'Rumah Tangga', price: 159000, stock: 55, min: 25, sold: 481, rating: 4.7, color: 'butter', icon: 'bi-droplet-fill', badge: '' },
  ];

  const customers = [
    ['Aulia Rahman', 'Bandung', 'VIP'], ['Bima Santoso', 'Jakarta', 'Reguler'], ['Citra Lestari', 'Surabaya', 'VIP'],
    ['Dimas Prakoso', 'Yogyakarta', 'Reguler'], ['Eka Wulandari', 'Semarang', 'Baru'], ['Fajar Nugraha', 'Medan', 'Reguler'],
    ['Gita Permata', 'Denpasar', 'VIP'], ['Hendra Wijaya', 'Malang', 'Reguler'], ['Indah Safitri', 'Bekasi', 'Baru'],
    ['Joko Susilo', 'Solo', 'Reguler'], ['Kirana Putri', 'Bogor', 'VIP'], ['Lukman Hakim', 'Makassar', 'Baru'],
    ['Maya Anggraini', 'Depok', 'Reguler'], ['Naufal Ramadhan', 'Palembang', 'Baru'],
  ].map(([name, city, segment], i) => {
    const orders = segment === 'VIP' ? 18 + Math.floor(rand() * 20) : segment === 'Baru' ? 1 + Math.floor(rand() * 3) : 4 + Math.floor(rand() * 9);
    return {
      id: `C-${pad(i + 1)}${pad(i * 7 % 90)}`, name, city, segment, orders,
      email: `${name.toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '.')}@mail.id`,
      phone: `0812-${1000 + Math.floor(rand() * 8999)}-${1000 + Math.floor(rand() * 8999)}`,
      spent: orders * (95000 + Math.floor(rand() * 90000)),
      joined: daysAgo(segment === 'Baru' ? 4 + i * 2 : 120 + i * 37),
      color: colors[i % colors.length],
    };
  });

  const payments = ['Transfer Bank', 'E-Wallet', 'QRIS', 'Kartu Kredit', 'COD'];
  const statusPool = ['completed', 'completed', 'completed', 'completed', 'shipped', 'shipped', 'processing', 'processing', 'pending', 'cancelled'];

  const orders = Array.from({ length: 48 }, (_, i) => {
    const product = pick(products);
    const customer = pick(customers);
    const qty = 1 + Math.floor(rand() * 4);
    const date = daysAgo(Math.floor(i * 0.62));
    let status = pick(statusPool);
    if (i < 3) status = ['pending', 'processing', 'pending'][i];
    if (i > 30 && status === 'pending') status = 'completed';
    return {
      id: `TM-${10540 - i}`, customerId: customer.id, customer: customer.name, email: customer.email, city: customer.city,
      productId: product.id, product: product.name, qty, price: product.price,
      amount: product.price * qty + 18000, shipping: 18000,
      date, time: `${pad(8 + Math.floor(rand() * 12))}:${pad(Math.floor(rand() * 60))}`,
      payment: pick(payments), status,
      address: `Jl. ${pick(['Melati', 'Kenanga', 'Mawar', 'Anggrek', 'Dahlia'])} No. ${1 + Math.floor(rand() * 90)}, ${customer.city}`,
    };
  });

  const transactions = (() => {
    const rows = orders.slice(0, 26).map((o, i) => ({
      id: `TRX-${9120 - i}`, date: o.date, description: `Pembayaran pesanan ${o.id}`, party: o.customer,
      type: o.status === 'cancelled' ? 'refund' : 'income', method: o.payment, amount: o.amount,
      status: o.status === 'pending' ? 'pending' : o.payment === 'COD' && o.status !== 'completed' ? 'pending' : 'success',
    }));
    const expenses = [['Restock kertas & tinta riso', 'Percetakan Mitra Jaya', 4850000], ['Biaya iklan Instagram', 'Meta Ads', 1750000], ['Sewa studio bulanan', 'Pemilik Gedung', 3200000], ['Gaji tim produksi', 'Internal', 9500000], ['Packaging & bubble wrap', 'Toko Kemasan Prima', 1240000], ['Ongkos kirim konsolidasi', 'J&T Express', 860000]];
    expenses.forEach(([description, party, amount], i) => rows.push({ id: `TRX-${9094 - i}`, date: daysAgo(2 + i * 4), description, party, type: 'expense', method: 'Transfer Bank', amount, status: 'success' }));
    rows.push({ id: 'TRX-9087', date: daysAgo(1), description: 'Settlement e-wallet', party: 'Payment Gateway', type: 'income', method: 'E-Wallet', amount: 6420000, status: 'failed' });
    return rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  })();

  const threads = [
    { id: 'm1', from: 'Aulia Rahman', email: 'aulia.rahman@mail.id', subject: 'Pesanan TM-10538 belum sampai', unread: true, minutes: 14, color: 'pink', messages: [
      { me: false, text: 'Halo, pesanan saya TM-10538 sudah lima hari belum sampai. Bisa dicek resinya?', time: '09:12' } ] },
    { id: 'm2', from: 'Citra Lestari', email: 'citra.lestari@mail.id', subject: 'Request custom stiker untuk acara', unread: true, minutes: 52, color: 'butter', messages: [
      { me: false, text: 'Kami butuh 300 stiker custom untuk acara kantor akhir bulan. Apakah bisa?', time: '08:30' },
      { me: true, text: 'Bisa, Kak! Kami kirim katalog ukuran dan harganya ya.', time: '08:41' },
      { me: false, text: 'Siap, ditunggu. Desain dari kami.', time: '08:55' } ] },
    { id: 'm3', from: 'Gita Permata', email: 'gita.permata@mail.id', subject: 'Terima kasih! Produknya lucu banget', unread: false, minutes: 180, color: 'mint', messages: [
      { me: false, text: 'Notebook-nya sampai dengan selamat, kualitas cetaknya keren. Terima kasih!', time: '06:05' },
      { me: true, text: 'Senang mendengarnya, Kak Gita! Ditunggu koleksi berikutnya ya.', time: '06:30' } ] },
    { id: 'm4', from: 'Hendra Wijaya', email: 'hendra.wijaya@mail.id', subject: 'Tanya stok Mug Keramik', unread: false, minutes: 420, color: 'sky', messages: [
      { me: false, text: 'Mug Keramik Tactile masih ada? Saya butuh 12 pcs untuk hadiah.', time: 'Kemarin' },
      { me: true, text: 'Stok tersisa 7 pcs, restock minggu depan. Mau kami kabari?', time: 'Kemarin' } ] },
    { id: 'm5', from: 'Kirana Putri', email: 'kirana.putri@mail.id', subject: 'Pembayaran QRIS gagal', unread: true, minutes: 1500, color: 'coral', messages: [
      { me: false, text: 'Saya sudah bayar lewat QRIS tapi status pesanan masih menunggu.', time: 'Kemarin' } ] },
    { id: 'm6', from: 'Maya Anggraini', email: 'maya.anggraini@mail.id', subject: 'Kerja sama reseller', unread: false, minutes: 2900, color: 'butter', messages: [
      { me: false, text: 'Halo, kami toko kado di Depok. Apakah ada program reseller?', time: '2 hari lalu' } ] },
  ];

  const notifications = [
    { id: 'n1', type: 'order', icon: 'bi-bag-check-fill', color: 'butter', title: 'Pesanan baru #TM-10540', text: 'Aulia Rahman memesan Notebook Riso A5 ×2.', minutes: 6, read: false },
    { id: 'n2', type: 'payment', icon: 'bi-credit-card-2-front-fill', color: 'mint', title: 'Pembayaran diterima', text: 'Rp 304.000 dari Citra Lestari via QRIS.', minutes: 38, read: false },
    { id: 'n3', type: 'stock', icon: 'bi-exclamation-triangle-fill', color: 'coral', title: 'Stok menipis', text: 'Mug Keramik Tactile tersisa 7 pcs.', minutes: 95, read: false },
    { id: 'n4', type: 'order', icon: 'bi-x-circle-fill', color: 'pink', title: 'Pesanan dibatalkan', text: '#TM-10533 dibatalkan oleh pelanggan.', minutes: 210, read: true },
    { id: 'n5', type: 'system', icon: 'bi-stars', color: 'sky', title: 'Laporan mingguan siap', text: 'Ringkasan penjualan 27 Nov – 3 Des sudah dibuat.', minutes: 600, read: true },
    { id: 'n6', type: 'payment', icon: 'bi-cash-coin', color: 'mint', title: 'Pencairan dana berhasil', text: 'Rp 12.480.000 masuk ke rekening utama.', minutes: 1400, read: true },
    { id: 'n7', type: 'system', icon: 'bi-shield-check', color: 'butter', title: 'Login perangkat baru', text: 'Chrome di Windows • Jakarta.', minutes: 2000, read: true },
  ];

  const activities = [
    { icon: 'bi-bag-plus-fill', color: 'butter', title: 'Pesanan baru diterima', text: '#TM-10540 • Aulia Rahman', minutes: 6 },
    { icon: 'bi-credit-card-fill', color: 'mint', title: 'Pembayaran selesai', text: '#TM-10538 • Rp 304.000', minutes: 38 },
    { icon: 'bi-person-plus-fill', color: 'sky', title: 'Pelanggan baru terdaftar', text: 'Naufal Ramadhan • Palembang', minutes: 76 },
    { icon: 'bi-box-seam-fill', color: 'pink', title: 'Stok produk diperbarui', text: 'Sticker Pack Starburst +200 pcs', minutes: 140 },
    { icon: 'bi-x-octagon-fill', color: 'coral', title: 'Pesanan dibatalkan', text: '#TM-10533 • Pembayaran kedaluwarsa', minutes: 210 },
  ];

  const stats = {
    revenue: { key: 'revenue', label: 'Total Pendapatan', value: 'Rp 698 jt', delta: 24.4, vs: 'vs Rp 561 jt tahun lalu', icon: 'bi-cash-stack', color: 'butter', series: [38, 42, 40, 51, 56, 61, 58, 66, 72, 69, 81, 64] },
    orders: { key: 'orders', label: 'Total Pesanan', value: '4.286', delta: 12.6, vs: 'vs 3.806 tahun lalu', icon: 'bi-bag-heart-fill', color: 'pink', series: [210, 240, 228, 305, 340, 362, 350, 398, 421, 405, 466, 361] },
    customers: { key: 'customers', label: 'Total Pelanggan', value: '2.841', delta: 8.2, vs: 'vs 2.625 tahun lalu', icon: 'bi-people-fill', color: 'mint', series: [118, 132, 141, 167, 190, 205, 198, 236, 254, 248, 291, 226] },
    products: { key: 'products', label: 'Total Produk', value: '186', delta: -2.4, vs: 'vs 191 tahun lalu', icon: 'bi-box2-heart-fill', color: 'sky', series: [190, 192, 195, 194, 198, 201, 199, 196, 193, 190, 188, 186] },
  };

  const chartData = {
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
    revenue: {
      weekly: { labels: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'], current: [12.4, 15.1, 11.8, 18.6, 21.3, 26.9, 19.2], previous: [10.2, 13.8, 12.6, 15.4, 18.1, 22.4, 17.5], caption: 'Minggu ini vs minggu lalu' },
      monthly: { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], current: [38, 42, 40, 51, 56, 61, 58, 66, 72, 69, 81, 64], previous: [31, 35, 38, 40, 44, 49, 50, 52, 57, 55, 62, 47], caption: '2026 vs 2025' },
      yearly: { labels: ['2022', '2023', '2024', '2025', '2026'], current: [286, 372, 455, 561, 698], previous: [210, 286, 372, 455, 561], caption: 'Tahunan, dibanding tahun sebelumnya' },
    },
    sales: { labels: ['Q1', 'Q2', 'Q3', 'Q4 (berjalan)'], previous: [1120, 1385, 1540, 1795], current: [1310, 1620, 1805, 1930] },
    acquisition: { new: [118, 132, 141, 167, 190, 205, 198, 236, 254, 248, 291, 226], returning: [260, 281, 297, 322, 355, 371, 380, 412, 440, 438, 487, 395] },
    categories: { labels: ['Alat Tulis', 'Fashion', 'Dekorasi', 'Aksesori', 'Rumah Tangga'], values: [248, 176, 131, 118, 94] },
    traffic: [
      { label: 'Instagram', value: 38, color: 'pink' }, { label: 'Pencarian organik', value: 27, color: 'sky' },
      { label: 'Langsung', value: 18, color: 'butter' }, { label: 'Marketplace', value: 11, color: 'mint' }, { label: 'Referral', value: 6, color: 'coral' },
    ],
    regions: [['Jabodetabek', 41], ['Jawa Barat', 19], ['Jawa Timur', 14], ['Bali & Nusa Tenggara', 9], ['Sumatra', 17]],
  };

  const revenueTarget = { target: 750000000, achieved: 698000000 };

  const events = [
    { day: 8, title: 'Rilis Zine Vol. 4', color: 'pink' }, { day: 12, title: 'Flash sale 12.12', color: 'coral' },
    { day: 15, title: 'Stock opname gudang', color: 'sky' }, { day: 20, title: 'Cetak ulang Notebook Riso', color: 'butter' },
    { day: 24, title: 'Batas pre-order Natal', color: 'mint' }, { day: 31, title: 'Tutup buku bulanan', color: 'sky' },
  ];

  const user = { name: 'Dinda Maharani', first: 'Dinda', role: 'Administrator', email: 'dinda@tactile.studio', phone: '0812-3456-7890', city: 'Bandung', bio: 'Mengelola toko kreatif Tactile Studio — dari katalog riso hingga pengiriman.' };

  TM.data = { statusMap, colors, categories, products, customers, orders, transactions, threads, notifications, activities, stats, chartData, revenueTarget, events, user, payments };
})();
