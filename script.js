/* ========== PENGATURAN (edit di sini) ========== */
const WA_NUMBER = "6281234567890";          // format 62..., tanpa + dan tanpa 0 di depan
const KONTAK_TELP = "+62 812-3456-7890";
const KONTAK_EMAIL = "info@sembakobarokah.id";

const KEMASAN = [
  { nama: "Dus karton segel amanah", biaya: 0 },
  { nama: "Gift box hampers", biaya: 15000 }
];

// Diskon kuantitas: dicek dari yang terbesar. Total paket >= min, maka potongan persen.
const DISKON_QTY = [ { min: 10, persen: 10 }, { min: 5, persen: 5 } ];

// 5 paket. Paket 2 sampai 5: isi nama, normal (harga normal), diskon, dan isi. Jika normal = 0, tampil "Segera hadir".
const PAKET = [
  { id: "murah", nama: "Paket Sembako Murah", ket: "Cocok untuk donasi ringan, berbagi ke tetangga, atau perhatian untuk sanak keluarga.",
    normal: 287000, diskon: 15, rating: 4.9, terjual: 18, top: false,
    isi: ["Beras 5 kg","Minyak goreng 1 lt","Kecap Bango 265 ml","Gula lokal 500 gr","Indomie goreng 3 pcs","Indomie ayam bawang 3 pcs","Teh Sariwangi isi 25","Blue Band margarin 220 gr","Mama Lemon cair 650 gr","Tisu 250 sheet 3 ply"] },
  { id: "p2", nama: "Paket Sembako 2", ket: "", normal: 0, diskon: 15, rating: 0, terjual: 0, top: false, isi: [] },
  { id: "p3", nama: "Paket Sembako 3", ket: "", normal: 0, diskon: 15, rating: 0, terjual: 0, top: false, isi: [] },
  { id: "p4", nama: "Paket Sembako 4", ket: "", normal: 0, diskon: 15, rating: 0, terjual: 0, top: false, isi: [] },
  { id: "p5", nama: "Paket Sembako 5", ket: "", normal: 0, diskon: 15, rating: 0, terjual: 0, top: false, isi: [] }
];
/* ================================================ */

const rp = n => "Rp " + Math.round(n).toLocaleString("id-ID");
const hargaAkhir = p => Math.round(p.normal * (1 - p.diskon / 100) / 500) * 500;
const $ = id => document.getElementById(id);
let cart = {};
try { cart = JSON.parse(localStorage.getItem("sb_cart") || "{}"); } catch (e) { cart = {}; }
let dlgId = null;

function save() { try { localStorage.setItem("sb_cart", JSON.stringify(cart)); } catch (e) {} }
function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 1800); }

function renderKatalog() {
  $("katalogGrid").innerHTML = PAKET.map(p => {
    if (!p.normal) return `<article class="card soon"><h3>${p.nama}</h3><p class="mut">Isi dan harga paket ini segera hadir.</p><div class="btns"><button class="btn" disabled>Segera hadir</button></div></article>`;
    return `<article class="card ${p.top ? "top" : ""}">
      <div class="row"><span class="ok">● Stok tersedia</span><span class="mut">${p.terjual} terjual/bln</span></div>
      <h3>${p.nama}</h3>
      <p class="mut">${p.ket}</p>
      <div class="mut">★ ${p.rating} (ulasan positif)</div>
      <div><span class="old">${rp(p.normal)}</span> <span class="off">-${p.diskon}%</span></div>
      <div class="price">${rp(hargaAkhir(p))}</div>
      <div class="btns"><button class="btn alt" data-det="${p.id}">Detail isi</button><button class="btn" data-add="${p.id}">+ Keranjang</button></div>
    </article>`;
  }).join("");
}

function add(id, n = 1) { cart[id] = (cart[id] || 0) + n; if (cart[id] <= 0) delete cart[id]; save(); renderCart(); }

function hitung() {
  let sub = 0, qty = 0;
  for (const id in cart) { const p = PAKET.find(x => x.id === id); if (p) { sub += hargaAkhir(p) * cart[id]; qty += cart[id]; } }
  const d = DISKON_QTY.find(x => qty >= x.min);
  const potong = d ? sub * d.persen / 100 : 0;
  const kem = KEMASAN[$("kemasan").selectedIndex] || KEMASAN[0];
  const biayaKem = kem.biaya * qty;
  return { sub, qty, potong, persen: d ? d.persen : 0, kem, biayaKem, total: sub - potong + biayaKem };
}

function renderCart() {
  const ids = Object.keys(cart).filter(id => PAKET.some(p => p.id === id));
  $("badge").textContent = ids.reduce((a, id) => a + cart[id], 0);
  $("cartList").innerHTML = ids.length ? ids.map(id => {
    const p = PAKET.find(x => x.id === id);
    return `<div class="line"><div><b>${p.nama}</b><div class="mut">${rp(hargaAkhir(p))} per paket</div></div>
      <div class="qty"><button data-min="${id}" aria-label="Kurangi">−</button><b>${cart[id]}</b><button data-plus="${id}" aria-label="Tambah">+</button></div></div>`;
  }).join("") : `<p class="empty">Keranjang masih kosong. Pilih paket di katalog untuk mulai.</p>`;
  const h = hitung();
  $("sum").innerHTML = `<div><span>Subtotal</span><span>${rp(h.sub)}</span></div>
    <div><span>Potongan kuantitas${h.persen ? " (" + h.persen + "%)" : ""}</span><span>− ${rp(h.potong)}</span></div>
    <div><span>Biaya kemasan</span><span>${rp(h.biayaKem)}</span></div>
    <div class="tot"><span>Estimasi total</span><span>${rp(h.total)}</span></div>`;
  $("kirim").disabled = !ids.length;
}

function kirimWA() {
  const h = hitung();
  if (!h.qty) return toast("Pilih paket dulu");
  if (!$("alamat").value.trim()) { $("alamat").focus(); return toast("Isi alamat pengiriman dulu"); }
  const baris = Object.keys(cart).map(id => { const p = PAKET.find(x => x.id === id); return p ? `- ${p.nama} x${cart[id]} (${rp(hargaAkhir(p))})` : ""; }).filter(Boolean).join("\n");
  const teks = `Halo Sembako Barokah, saya ingin memesan:\n${baris}\n\nKemasan: ${h.kem.nama}\nUcapan kartu: ${$("ucapan").value.trim() || "-"}\nAlamat: ${$("alamat").value.trim()}\n\nEstimasi total: ${rp(h.total)}`;
  window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(teks)}`, "_blank", "noopener");
}

document.addEventListener("click", e => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.add) { add(t.dataset.add); toast("Ditambahkan ke keranjang"); }
  if (t.dataset.plus) add(t.dataset.plus, 1);
  if (t.dataset.min) add(t.dataset.min, -1);
  if (t.dataset.det) {
    const p = PAKET.find(x => x.id === t.dataset.det); dlgId = p.id;
    $("dlgTitle").textContent = p.nama;
    $("dlgList").innerHTML = p.isi.map(i => `<li>${i}</li>`).join("");
    $("dlg").showModal();
  }
});
$("dlgAdd").onclick = () => { add(dlgId); $("dlg").close(); toast("Ditambahkan ke keranjang"); };
$("dlgClose").onclick = () => $("dlg").close();
$("cartBtn").onclick = () => $("pesanan").scrollIntoView({ behavior: "smooth" });
$("kemasan").onchange = renderCart;
$("kirim").onclick = kirimWA;

$("kemasan").innerHTML = KEMASAN.map(k => `<option>${k.nama}${k.biaya ? " (+" + rp(k.biaya) + " per paket)" : " (gratis)"}</option>`).join("");
$("waKonsul").href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent("Halo Sembako Barokah, saya ingin konsultasi paket custom.")}`;
$("ftTel").textContent = "Telepon: " + KONTAK_TELP;
$("ftMail").textContent = "Email: " + KONTAK_EMAIL;
renderKatalog();
renderCart();
