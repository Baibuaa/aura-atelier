const FREE_SHIPPING_THRESHOLD = 2500;
const SHIPPING_FEE = 80;

const state = {
  category: "all",
  mood: "all",
  search: "",
  sort: "featured",
  selectedSizes: {},
  cart: []
};

PRODUCTS.forEach((p) => {
  state.selectedSizes[p.id] = "50ml";
});

const productGrid = document.getElementById("productGrid");
const emptyState = document.getElementById("emptyState");
const resultCount = document.getElementById("resultCount");
const catalogHeading = document.getElementById("catalogHeading");
const searchDrawer = document.getElementById("searchDrawer");
const searchInput = document.getElementById("searchInput");
const cartDrawer = document.getElementById("cartDrawer");
const cartBackdrop = document.getElementById("cartBackdrop");
const quickViewModal = document.getElementById("quickViewModal");
const modalBody = document.getElementById("modalBody");
const toastEl = document.getElementById("toast");

function formatTHB(amount) {
  return "฿" + Number(amount).toLocaleString("th-TH");
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 2400);
}

function getFilteredProducts() {
  const q = state.search.trim().toLowerCase();

  let list = PRODUCTS.filter((item) => {
    const matchCat = state.category === "all" || item.category === state.category;
    const matchMood = state.mood === "all" || item.moods.includes(state.mood);
    const searchableText = [
      item.name,
      item.thaiSubtitle,
      item.categoryLabel,
      item.topNotes,
      item.heartNotes,
      item.baseNotes,
      item.description
    ]
      .join(" ")
      .toLowerCase();
    const matchSearch = !q || searchableText.includes(q);
    return matchCat && matchMood && matchSearch;
  });

  if (state.sort === "price-asc") {
    list = [...list].sort((a, b) => a.prices[state.selectedSizes[a.id]] - b.prices[state.selectedSizes[b.id]]);
  } else if (state.sort === "price-desc") {
    list = [...list].sort((a, b) => b.prices[state.selectedSizes[b.id]] - a.prices[state.selectedSizes[a.id]]);
  } else if (state.sort === "name") {
    list = [...list].sort((a, b) => a.name.localeCompare(b.name, "th"));
  }

  return list;
}

function renderProducts() {
  const list = getFilteredProducts();
  const activeCatTab = document.querySelector(`.cat-tab[data-category="${state.category}"]`);
  catalogHeading.textContent =
    state.category === "all"
      ? "น้ำหอมทั้งหมด"
      : activeCatTab
      ? `คอลเลกชัน${activeCatTab.textContent.trim()}`
      : "น้ำหอมทั้งหมด";

  resultCount.textContent = `แสดง ${list.length} กลิ่น`;

  if (!list.length) {
    productGrid.innerHTML = "";
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  productGrid.innerHTML = list
    .map((item) => {
      const size = state.selectedSizes[item.id] || "50ml";
      const price = item.prices[size];
      const sizes = ["30ml", "50ml", "100ml"];

      return `
        <article class="product-card" data-id="${item.id}">
          <div class="card-visual" style="background: ${item.gradient}" onclick="openQuickView('${item.id}')">
            <div class="card-tag-row">
              <span class="card-tag">${item.tag}</span>
              <button type="button" class="card-quick-btn" onclick="event.stopPropagation(); openQuickView('${item.id}')">ดูโน้ตกลิ่น</button>
            </div>
            <div class="mini-bottle">
              <span>${item.name.split(" ")[0]}</span>
            </div>
          </div>

          <div class="card-body">
            <span class="card-cat">${item.categoryLabel}</span>
            <h3 class="card-title" onclick="openQuickView('${item.id}')">${item.name}</h3>
            <p class="card-notes">${item.thaiSubtitle} · ${item.topNotes}, ${item.heartNotes}</p>

            <div class="size-selector" role="group" aria-label="เลือกขนาดขวด ${item.name}">
              ${sizes
                .map(
                  (s) => `
                <button
                  type="button"
                  class="size-btn ${size === s ? "active" : ""}"
                  onclick="selectSize('${item.id}', '${s}')"
                >${s}</button>
              `
                )
                .join("")}
            </div>

            <div class="card-footer">
              <span class="card-price">${formatTHB(price)}</span>
              <button type="button" class="btn btn-sm btn-primary" onclick="addToCart('${item.id}')">
                + เพิ่มลงตะกร้า
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

window.selectSize = function (productId, size) {
  state.selectedSizes[productId] = size;
  renderProducts();
};

window.addToCart = function (productId, customSize = null) {
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product) return;

  const size = customSize || state.selectedSizes[productId] || "50ml";
  const unitPrice = product.prices[size];
  const existing = state.cart.find((c) => c.id === productId && c.size === size);

  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({
      id: product.id,
      name: product.name,
      size,
      price: unitPrice,
      qty: 1
    });
  }

  renderCart();
  showToast(`เพิ่ม ${product.name} (${size}) ลงตะกร้าแล้ว`);
};

window.updateCartQty = function (index, delta) {
  const item = state.cart[index];
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    state.cart.splice(index, 1);
  }
  renderCart();
};

function renderCart() {
  const cartCount = document.getElementById("cartCount");
  const cartSubCount = document.getElementById("cartSubCount");
  const cartItems = document.getElementById("cartItems");
  const shippingText = document.getElementById("shippingText");
  const shippingFill = document.getElementById("shippingFill");
  const shippingFeeText = document.getElementById("shippingFeeText");
  const cartTotalText = document.getElementById("cartTotalText");
  const checkoutBtn = document.getElementById("checkoutBtn");

  const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  cartCount.textContent = totalQty;
  cartSubCount.textContent = `${totalQty} รายการ`;

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));
  shippingFill.style.width = `${progress}%`;

  if (subtotal >= FREE_SHIPPING_THRESHOLD) {
    shippingText.textContent = "ยินดีด้วย! คุณได้รับสิทธิ์จัดส่งฟรีทั่วประเทศแล้ว";
  } else {
    shippingText.textContent = `ช้อปเพิ่มอีก ${formatTHB(remaining)} เพื่อรับสิทธิ์ส่งฟรีทั่วประเทศ`;
  }

  if (!state.cart.length) {
    cartItems.innerHTML = `
      <div class="cart-empty">
        <p>ยังไม่มีน้ำหอมในตะกร้าของคุณ</p>
        <p style="font-size:0.84rem; margin-top:6px;">เลือกกลิ่นที่คุณชื่นชอบเพื่อเริ่มต้นสร้างซิกเนเจอร์ของคุณ</p>
      </div>
    `;
    shippingFeeText.textContent = formatTHB(0);
    cartTotalText.textContent = formatTHB(0);
    checkoutBtn.disabled = true;
    return;
  }

  checkoutBtn.disabled = false;
  const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const grandTotal = subtotal + shippingFee;

  cartItems.innerHTML = state.cart
    .map(
      (item, idx) => `
      <div class="cart-item">
        <div>
          <div class="cart-item-title">${item.name}</div>
          <div class="cart-item-meta">ขนาด ${item.size} · ${formatTHB(item.price)} / ขวด</div>
        </div>
        <div style="display:flex; align-items:center; gap:10px;">
          <div class="qty-box">
            <button type="button" class="qty-btn" onclick="updateCartQty(${idx}, -1)">−</button>
            <span>${item.qty}</span>
            <button type="button" class="qty-btn" onclick="updateCartQty(${idx}, 1)">+</button>
          </div>
          <strong style="min-width:66px; text-align:right; font-size:0.9rem;">${formatTHB(item.price * item.qty)}</strong>
        </div>
      </div>
    `
    )
    .join("");

  shippingFeeText.textContent = shippingFee === 0 ? "ฟรี" : formatTHB(shippingFee);
  cartTotalText.textContent = formatTHB(grandTotal);
}

window.openQuickView = function (productId) {
  const item = PRODUCTS.find((p) => p.id === productId);
  if (!item) return;

  const activeSize = state.selectedSizes[item.id] || "50ml";

  modalBody.innerHTML = `
    <div class="modal-grid">
      <div class="modal-art" style="background: ${item.gradient}">
        <div class="mini-bottle" style="transform: scale(1.35);">
          <span>${item.name.split(" ")[0]}</span>
        </div>
      </div>
      <div>
        <span class="card-cat">${item.categoryLabel} · ${item.tag}</span>
        <h2 id="modalTitle" style="font-size:1.85rem; margin:4px 0;">${item.name}</h2>
        <p style="color:var(--muted); font-size:0.9rem; margin-bottom:10px;">${item.thaiSubtitle}</p>
        <p style="font-size:0.92rem;">${item.description}</p>

        <div class="notes-list">
          <p><strong>Top Notes:</strong> ${item.topNotes}</p>
          <p><strong>Heart Notes:</strong> ${item.heartNotes}</p>
          <p><strong>Base Notes:</strong> ${item.baseNotes}</p>
        </div>

        <div class="size-selector">
          ${["30ml", "50ml", "100ml"]
            .map(
              (s) => `
            <button
              type="button"
              class="size-btn ${activeSize === s ? "active" : ""}"
              data-modal-size="${s}"
              onclick="updateModalSize('${item.id}', '${s}')"
            >${s} (${formatTHB(item.prices[s])})</button>
          `
            )
            .join("")}
        </div>

        <button type="button" class="btn btn-primary btn-block" id="modalAddBtn">
          เพิ่มลงตะกร้า · ${formatTHB(item.prices[activeSize])}
        </button>
      </div>
    </div>
  `;

  document.getElementById("modalAddBtn").onclick = () => {
    const chosen = state.selectedSizes[item.id] || "50ml";
    addToCart(item.id, chosen);
    closeModal();
    openCart();
  };

  quickViewModal.classList.add("open");
  quickViewModal.setAttribute("aria-hidden", "false");
};

window.updateModalSize = function (productId, size) {
  const item = PRODUCTS.find((p) => p.id === productId);
  if (!item) return;
  state.selectedSizes[productId] = size;

  document.querySelectorAll("[data-modal-size]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.modalSize === size);
  });

  const addBtn = document.getElementById("modalAddBtn");
  if (addBtn) {
    addBtn.textContent = `เพิ่มลงตะกร้า · ${formatTHB(item.prices[size])}`;
  }
  renderProducts();
};

function closeModal() {
  quickViewModal.classList.remove("open");
  quickViewModal.setAttribute("aria-hidden", "true");
}

function openCart() {
  cartDrawer.classList.add("open");
  cartBackdrop.classList.add("open");
}

function closeCart() {
  cartDrawer.classList.remove("open");
  cartBackdrop.classList.remove("open");
}

document.getElementById("searchToggleBtn").addEventListener("click", () => {
  searchDrawer.classList.toggle("open");
  if (searchDrawer.classList.contains("open")) {
    searchInput.focus();
  }
});

document.getElementById("clearSearchBtn").addEventListener("click", () => {
  searchInput.value = "";
  state.search = "";
  renderProducts();
});

searchInput.addEventListener("input", (e) => {
  state.search = e.target.value;
  renderProducts();
});

document.getElementById("categoryTabs").addEventListener("click", (e) => {
  const tab = e.target.closest(".cat-tab");
  if (!tab) return;
  state.category = tab.dataset.category;
  document.querySelectorAll(".cat-tab").forEach((t) => t.classList.remove("active"));
  tab.classList.add("active");
  renderProducts();
});

document.querySelectorAll(".nav-links a[data-filter]").forEach((link) => {
  link.addEventListener("click", () => {
    const cat = link.dataset.filter;
    state.category = cat;
    document.querySelectorAll(".cat-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.category === cat);
    });
    renderProducts();
  });
});

document.getElementById("moodPills").addEventListener("click", (e) => {
  const pill = e.target.closest(".mood-pill");
  if (!pill) return;
  state.mood = pill.dataset.mood;
  document.querySelectorAll(".mood-pill").forEach((p) => p.classList.remove("active"));
  pill.classList.add("active");
  renderProducts();
});

document.getElementById("sortSelect").addEventListener("change", (e) => {
  state.sort = e.target.value;
  renderProducts();
});

document.getElementById("resetFiltersBtn").addEventListener("click", () => {
  state.category = "all";
  state.mood = "all";
  state.search = "";
  state.sort = "featured";
  searchInput.value = "";
  document.getElementById("sortSelect").value = "featured";
  document.querySelectorAll(".cat-tab").forEach((t) => t.classList.toggle("active", t.dataset.category === "all"));
  document.querySelectorAll(".mood-pill").forEach((p) => p.classList.toggle("active", p.dataset.mood === "all"));
  renderProducts();
});

document.getElementById("featuredQuickBtn").addEventListener("click", () => {
  openQuickView("velvet-oud");
});

document.getElementById("openCartBtn").addEventListener("click", openCart);
document.getElementById("closeCartBtn").addEventListener("click", closeCart);
cartBackdrop.addEventListener("click", closeCart);

document.getElementById("closeModalBtn").addEventListener("click", closeModal);
quickViewModal.addEventListener("click", (e) => {
  if (e.target === quickViewModal) closeModal();
});

document.getElementById("checkoutBtn").addEventListener("click", () => {
  if (!state.cart.length) return;
  const orderNumber = "AURA-" + Math.floor(100000 + Math.random() * 900000);
  state.cart = [];
  renderCart();
  closeCart();
  showToast(`ยืนยันคำสั่งซื้อเรียบร้อยแล้ว (#${orderNumber})`);
});

renderProducts();
renderCart();
