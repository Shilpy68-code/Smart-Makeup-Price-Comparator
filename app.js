// Makeup Price Comparator - client-side demo (no backend)

const DATA = {
  stores: [
    { id: 'lakme', name: 'Lakme', brandColor: '#ff4fd8' },
    { id: 'maybelline', name: 'Maybelline', brandColor: '#6c5cff' },
    { id: 'sephora', name: 'Sephora', brandColor: '#43f59b' },
    { id: 'dotnkey', name: 'Dot & Key', brandColor: '#ffd166' },
    { id: 'swissbeauty', name: 'Swiss Beauty', brandColor: '#ff5a7a' }
  ],
  shoppingPlatforms: [
    'Amazon',
    'Nykaa',
    'Myntra',
    'Flipkart',
    'Official Websites'
  ],
  products: [
    { id: 'p1', storeId: 'lakme', name: 'L.A. Girl Setting Powder (Soft Glow)', category: 'Powder' },
    { id: 'p2', storeId: 'lakme', name: '9 to 5 Primer + Base (Radiant)', category: 'Primer' },
    { id: 'p3', storeId: 'maybelline', name: 'Fit Me Compact (Natural Finish)', category: 'Compact' },
    { id: 'p4', storeId: 'maybelline', name: 'Instant Age Rewind Concealer (Bright)', category: 'Concealer' },
    { id: 'p5', storeId: 'sephora', name: 'Silk Hydra Serum (Velvet Hydration)', category: 'Skincare' },
    { id: 'p6', storeId: 'sephora', name: 'Pro Brush Cleaner Kit (Glow Tool Care)', category: 'Tools' },
    { id: 'p7', storeId: 'dotnkey', name: 'Vitamin C Glow Face Wash', category: 'Skincare' },
    { id: 'p8', storeId: 'dotnkey', name: 'Ceramide Moisture Cream (Barrier Support)', category: 'Moisturizer' },
    { id: 'p9', storeId: 'swissbeauty', name: 'Matte Liquid Lipstick (Long Wear)', category: 'Lipstick' },
    { id: 'p10', storeId: 'swissbeauty', name: '24H Stay Kajal (Smudge Proof)', category: 'Kajal' }
  ],
  // platform price matrix: deterministic pseudo-pricing for demo
  // price = base * factor + storeOffset
  pricing: {
    storeOffsets: { lakme: 0, maybelline: 120, sephora: 220, dotnkey: 90, swissbeauty: 60 },
    baseByProduct: {
      p1: 899, p2: 799, p3: 1099, p4: 1299, p5: 1599, p6: 999,
      p7: 699, p8: 899, p9: 549, p10: 499
    },
    factorByPlatform: {
      'Amazon': 1.00,
      'Nykaa': 1.03,
      'Myntra': 0.98,
      'Flipkart': 0.95,
      'Official Websites': 1.07
    }
  }
};

const LS_KEYS = {
  user: 'mpc_user',
  cart: 'mpc_cart'
};

function $(sel, root=document){ return root.querySelector(sel); }
function $all(sel, root=document){ return Array.from(root.querySelectorAll(sel)); }

function formatINR(n){
  try{ return new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:0}).format(n); }
  catch{ return '₹' + Math.round(n); }
}

function priceFor(productId, platform){
  const base = DATA.pricing.baseByProduct[productId] ?? 800;
  const factor = DATA.pricing.factorByPlatform[platform] ?? 1;
  // small product-specific jitter
  let jitter = 0;
  for(const ch of productId){ jitter += ch.charCodeAt(0); }
  jitter = (jitter % 37) - 18; // -18..18
  const storeOffset = (() => {
    const p = DATA.products.find(x=>x.id===productId);
    return DATA.pricing.storeOffsets[p?.storeId] ?? 0;
  })();

  return Math.max(99, Math.round(base * factor + storeOffset + jitter));
}

function getStoreById(id){ return DATA.stores.find(s=>s.id===id); }

function ensurePageState(){
  // Create common header active chip
  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const map = {
    'index.html':'home',
    'products.html':'products',
    'compare.html':'compare',
    'offers.html':'offers',
    'checkout.html':'checkout'
  };
  const active = map[page] ?? '';
  $all('[data-nav]').forEach(el=>{
    if(el.dataset.nav === active) el.classList.add('active');
  });
}

function toast(msg){
  const el = $('#toast');
  if(!el) return;
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(el._t);
  el._t = setTimeout(()=>{ el.style.display='none'; }, 2200);
}

function getUser(){
  try{ return JSON.parse(localStorage.getItem(LS_KEYS.user)); }catch{ return null; }
}
function setUser(u){ localStorage.setItem(LS_KEYS.user, JSON.stringify(u)); }
function logout(){ localStorage.removeItem(LS_KEYS.user); }

function getCart(){
  try{ return JSON.parse(localStorage.getItem(LS_KEYS.cart)) ?? []; }catch{ return []; }
}
function setCart(cart){ localStorage.setItem(LS_KEYS.cart, JSON.stringify(cart)); }

function addToCart(item){
  const cart = getCart();
  const idx = cart.findIndex(x => x.productId===item.productId && x.platform===item.platform);
  if(idx>=0){ cart[idx].qty += item.qty; }
  else cart.push(item);
  setCart(cart);
}

function updateQty(productId, platform, delta){
  const cart = getCart();
  const idx = cart.findIndex(x => x.productId===productId && x.platform===platform);
  if(idx<0) return;
  cart[idx].qty += delta;
  if(cart[idx].qty<=0) cart.splice(idx,1);
  setCart(cart);
}

function cartTotal(){
  const cart = getCart();
  return cart.reduce((sum, it) => sum + it.price * it.qty, 0);
}

function renderAuth(){
  const user = getUser();
  const btnLogin = $('#authPrimary');
  const userChip = $('#userChip');
  if(!btnLogin || !userChip) return;

  if(user){
    userChip.style.display = 'inline-flex';
    btnLogin.textContent = 'Logout';
    btnLogin.onclick = () => {
      logout();
      renderAuth();
      toast('Logged out');
    };
    userChip.textContent = `Hi, ${user.name}`;
  }else{
    userChip.style.display = 'none';
    btnLogin.textContent = 'Login / Register';
    btnLogin.onclick = () => {
      $('#authModal')?.scrollIntoView({behavior:'smooth', block:'start'});
      toast('Use the form below to login or create an account');
      const form = $('#authModeSwitch');
      form?.focus?.();
    };
  }
}

function renderProductsList({filterStoreId=null, category=null}={}){
  const root = $('#productGrid');
  if(!root) return;
  root.innerHTML = '';

  const prods = DATA.products.filter(p => {
    if(filterStoreId && p.storeId !== filterStoreId) return false;
    if(category && p.category !== category) return false;
    return true;
  });

  for(const p of prods){
    const store = getStoreById(p.storeId);
    // best price across platforms
    let best = { platform:null, price:Infinity };
    for(const platform of DATA.shoppingPlatforms){
      const price = priceFor(p.id, platform);
      if(price < best.price) best = { platform, price };
    }

    const card = document.createElement('div');
    card.className = 'productCard';
    card.innerHTML = `
      <div class="productTop">
        <div class="badge" style="margin-bottom:10px">
          <span class="dot" style="background:${store?.brandColor ?? 'var(--brand)'}"></span>
          ${store?.name ?? p.storeId}
        </div>
        <p class="productName">${p.name}</p>
        <p class="productBrand">Category: ${p.category}</p>
      </div>
      <div class="productBody">
        <div class="priceRow">
          <div>
            <div class="bigPrice">${formatINR(best.price)}</div>
            <div class="small">Best at <b>${best.platform}</b></div>
          </div>
          <button class="primaryBtn" style="padding:10px 12px; border-radius:14px" onclick="window.__mpc.addQuickBuy('${p.id}','${best.platform}','${best.price}')">Buy</button>
        </div>
        <div class="hr"></div>
        <button class="ghostBtn" style="width:100%" onclick="location.href='compare.html?productId=${p.id}'">Compare prices</button>
      </div>
    `;
    root.appendChild(card);
  }
}

function renderCompare(){
  const root = $('#compareTable');
  if(!root) return;

  const params = new URLSearchParams(location.search);
  const productId = params.get('productId') || DATA.products[0].id;
  const product = DATA.products.find(p=>p.id===productId) || DATA.products[0];
  $('#compareTitle') && ($('#compareTitle').textContent = product.name);

  const rows = DATA.shoppingPlatforms.map(platform => {
    const price = priceFor(product.id, platform);
    return { platform, price };
  }).sort((a,b)=>a.price-b.price);

  root.innerHTML = '';
  for(const r of rows){
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="font-weight:850">${r.platform}</td>
      <td>${formatINR(r.price)}</td>
      <td>
        <button class="primaryBtn" style="padding:10px 12px" onclick="window.__mpc.addToCartFromCompare('${product.id}','${r.platform}','${r.price}')">Add to cart</button>
      </td>
    `;
    root.appendChild(tr);
  }
}

function renderCheckout(){
  const root = $('#cartTbody');
  if(!root) return;

  const cart = getCart();
  root.innerHTML = '';

  const rows = cart.map(it => {
    const product = DATA.products.find(p=>p.id===it.productId);
    const store = getStoreById(product?.storeId);
    return { it, product, store };
  });

  if(rows.length===0){
    root.innerHTML = `<tr><td colspan="4" style="color:var(--muted2)">Your cart is empty. Add items from Products or Compare.</td></tr>`;
  }else{
    for(const {it, product, store} of rows){
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <div class="badge" style="border-color:rgba(255,255,255,.14)">
            <span class="dot" style="background:${store?.brandColor ?? 'var(--brand)'}"></span>
            ${store?.name ?? it.productId}
          </div>
          <div style="margin-top:8px; font-weight:850">${product?.name ?? it.productId}</div>
          <div class="small">Platform: <b>${it.platform}</b></div>
        </td>
        <td>${formatINR(it.price)}</td>
        <td>
          <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap">
            <button class="ghostBtn" style="padding:8px 10px; border-radius:12px" onclick="window.__mpc.changeQty('${it.productId}','${it.platform}',-1)">-</button>
            <div style="font-weight:900">${it.qty}</div>
            <button class="ghostBtn" style="padding:8px 10px; border-radius:12px" onclick="window.__mpc.changeQty('${it.productId}','${it.platform}',1)">+</button>
          </div>
        </td>
        <td style="font-weight:900">${formatINR(it.price * it.qty)}</td>
      `;
      root.appendChild(tr);
    }
  }

  const totalEl = $('#cartTotal');
  if(totalEl) totalEl.textContent = formatINR(cartTotal());

  // Demo checkout action
  const placeOrder = $('#placeOrder');
  if(placeOrder){
    placeOrder.onclick = () => {
      const user = getUser();
      if(!user){ toast('Login first to checkout'); return; }
      if(getCart().length===0){ toast('Cart is empty'); return; }
      setCart([]);
      renderCheckout();
      toast('Order placed (demo)!');
    };
  }
}

function wireGlobal(){
  window.__mpc = {
    addQuickBuy(productId, platform, price){
      addToCart({ productId, platform, price, qty: 1 });
      toast('Added to cart');
    },
    addToCartFromCompare(productId, platform, price){
      addToCart({ productId, platform, price, qty: 1 });
      toast('Added to cart');
    },
    changeQty(productId, platform, delta){
      updateQty(productId, platform, delta);
      renderCheckout();
    }
  };
}

function init(){
  ensurePageState();
  renderAuth();
  wireGlobal();

  // page-specific renders
  renderCompare();
  renderCheckout();
  renderProductsList();

  // Home filters (optional)
  const storeSelect = $('#storeFilter');
  if(storeSelect){
    storeSelect.onchange = () => {
      const v = storeSelect.value;
      renderProductsList({ filterStoreId: v === 'all' ? null : v });
    };
  }

  const categorySelect = $('#categoryFilter');
  if(categorySelect){
    categorySelect.onchange = () => {
      const storeV = ($('#storeFilter')?.value ?? 'all');
      const catV = categorySelect.value;
      renderProductsList({
        filterStoreId: storeV === 'all' ? null : storeV,
        category: catV === 'all' ? null : catV
      });
    };
  }

  // Auth form (Home)
  const authForm = $('#authForm');
  if(authForm){
    authForm.onsubmit = (e) => {
      e.preventDefault();
      const mode = $('#authMode').value; // login/register
      const name = $('#authName').value.trim();
      const email = $('#authEmail').value.trim().toLowerCase();
      const password = $('#authPassword').value;

      if(!email || !password){ toast('Email and password required'); return; }

      if(mode === 'register'){
        if(name.length < 2){ toast('Enter your name'); return; }
        setUser({ name, email });
        toast('Account created');
      } else {
        const existing = getUser();
        // Demo: accept any credentials as long as a user exists OR create on login if none
        if(existing && existing.email !== email){ toast('User not found (demo). Register first.'); return; }
        if(!existing){ setUser({ name: name || 'Beauty Fan', email }); }
        toast('Logged in');
      }

      renderAuth();
      // Navigate to Products for a better flow
      setTimeout(()=>{ location.href = 'products.html'; }, 550);
    };

    const modeSelect = $('#authMode');
    if(modeSelect){
      const sync = () => {
        const isReg = modeSelect.value === 'register';
        const nameWrap = $('#authNameWrap');
        if(nameWrap) nameWrap.style.display = isReg ? 'block' : 'none';
        const title = $('#authTitle');
        if(title) title.textContent = isReg ? 'Create your Beauty Account' : 'Welcome back';
      };
      sync();
      modeSelect.onchange = sync;
    }
  }

  // dynamic compare selection on Compare page
  const productSelect = $('#productSelect');
  if(productSelect){
    productSelect.innerHTML = '';
    for(const p of DATA.products){
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      productSelect.appendChild(opt);
    }

    const params = new URLSearchParams(location.search);
    const pid = params.get('productId');
    if(pid) productSelect.value = pid;

    productSelect.onchange = () => {
      location.href = `compare.html?productId=${productSelect.value}`;
    };
  }

  // offers/store page summary
  const offersRoot = $('#offersRoot');
  if(offersRoot){
    const best = {};
    for(const p of DATA.products){
      let bestIt = { platform: null, price: Infinity };
      for(const platform of DATA.shoppingPlatforms){
        const price = priceFor(p.id, platform);
        if(price < bestIt.price) bestIt = { platform, price };
      }
      best[p.id] = bestIt;
    }

    const platforms = DATA.shoppingPlatforms;
    const byPlatform = platforms.map(pl => {
      const items = DATA.products.map(p => ({
        product: p,
        price: priceFor(p.id, pl)
      })).sort((a,b)=>a.price-b.price);
      const top3 = items.slice(0,3);
      return {
        platform: pl,
        top3
      };
    });

    offersRoot.innerHTML = '';
    byPlatform.forEach(sec => {
      const div = document.createElement('div');
      div.className = 'panel';
      div.innerHTML = `
        <div class="panelHeader">
          <h2>${sec.platform}</h2>
          <div class="meta">Top deals today</div>
        </div>
        <div class="panelBody">
          <div class="cardList" style="grid-template-columns: repeat(2, 1fr);">
            ${sec.top3.map(it => {
              const store = getStoreById(it.product.storeId);
              return `
                <div class="productCard" style="box-shadow:none">
                  <div class="productTop">
                    <div class="badge" style="margin-bottom:10px">
                      <span class="dot" style="background:${store?.brandColor ?? 'var(--brand)'}"></span>
                      ${store?.name ?? it.product.storeId}
                    </div>
                    <p class="productName">${it.product.name}</p>
                    <p class="productBrand">${it.product.category}</p>
                  </div>
                  <div class="productBody">
                    <div class="bigPrice">${formatINR(it.price)}</div>
                    <div class="small" style="margin-bottom:10px">Best at this store among platforms (demo)</div>
                    <button class="primaryBtn" style="padding:10px 12px" onclick="window.__mpc.addQuickBuy('${it.product.id}','${sec.platform}','${it.price}')">Add</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
      offersRoot.appendChild(div);
    });
  }
}

document.addEventListener('DOMContentLoaded', init);

