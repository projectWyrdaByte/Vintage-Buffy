const FREE_SHIPPING_OVER = 200;
const SHIPPING_PRICE = 30;

const $ = (selector, root = document) => root.querySelector(selector);
const params = new URLSearchParams(location.search);

/* ---------- Ajutoare ---------- */

const lei = (value) =>
  `${Number(value).toLocaleString("ro-RO", {
    minimumFractionDigits: value % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  })} lei`;

// "0.5kg" -> "0,5 kg"
const unit = (text) => text.replace(".", text === "buc." ? "." : ",").replace(/(\d)(k?g)$/, "$1 $2");

const productCount = (n) => {
  if (n === 1) return "1 produs";
  const rest = n % 100;
  return rest === 0 || rest > 19 ? `${n} de produse` : `${n} produse`;
};

const imageUrl = (file) => `image/${encodeURIComponent(file)}`;
const findProduct = (id) => products.find((p) => p.id === id);

const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

/* ---------- Coșul (localStorage) ---------- */

function getCart() {
  try {
    const items = JSON.parse(localStorage.getItem("items")) || [];
    return items.filter((item) => findProduct(item.id) && item.count > 0);
  } catch {
    return [];
  }
}

function saveCart(items) {
  localStorage.setItem("items", JSON.stringify(items));
  updateCartCount();
}

function addToCart(id, count = 1) {
  const items = getCart();
  const existing = items.find((item) => item.id === id);
  if (existing) existing.count += count;
  else items.unshift({ id, count });
  saveCart(items);
  toast(`${findProduct(id).name}: adăugat în coș`, '<a href="cart.html">Vezi coșul</a>');
}

function updateCartCount() {
  const total = getCart().reduce((sum, item) => sum + item.count, 0);
  $(".cart-count").textContent = total;
  $(".cart-link").setAttribute("aria-label", `Coș, ${productCount(total)}`);
}

/* ---------- Notificare ---------- */

let toastTimer;
const hideToast = () => $(".toast").classList.remove("show");
const holdToast = () => clearTimeout(toastTimer);
const scheduleToast = () => {
  holdToast();
  toastTimer = setTimeout(hideToast, 5000);
};

function toast(message, action = "", onAction) {
  const box = $(".toast");
  box.innerHTML = `<span>${message}</span>${action}`;
  box.classList.add("show");
  $("button", box)?.addEventListener("click", () => {
    onAction();
    hideToast();
  });
  scheduleToast();
}

/* ---------- Bucăți de interfață ---------- */

const productCard = (p, heading = "h3") => `
  <li class="card" data-cat="${p.categoryId}">
    <div class="card-img"><img src="${imageUrl(p.image1)}" alt="" loading="lazy"></div>
    <${heading}><a href="product.html?id=${p.id}">${p.name}</a></${heading}>
    <div class="card-foot">
      <p class="price">${lei(p.pret1)} <span class="unit">/ ${unit(p.kg1)}</span></p>
      <button class="add" type="button" data-add="${p.id}" aria-label="Adaugă în coș: ${p.name}">${icon("plus")}Adaugă</button>
    </div>
  </li>`;

const categoryTile = (c) => `
  <li><a class="tin" data-cat="${c.id}" href="products.html?categoryId=${c.id}">
    <span class="tin-name">${c.denumire}</span>
    <span class="tin-count">${productCount(products.filter((p) => p.categoryId === c.id).length)}</span>
    <img src="${imageUrl(c.img)}" alt="" loading="lazy">
  </a></li>`;

const stepper = (count, name, min) => `
  <div class="stepper" role="group" aria-label="Cantitate: ${name}">
    <button type="button" data-step="-1" aria-label="Scade cantitatea" ${count <= min ? "disabled" : ""}>${icon("minus")}</button>
    <output aria-live="polite">${count}</output>
    <button type="button" data-step="1" aria-label="Crește cantitatea">${icon("plus")}</button>
  </div>`;

/* ---------- Pagini ---------- */

function initTins() {
  $("#tins").innerHTML = categorii.map(categoryTile).join("");
}

function initHome() {
  initTins();
  $("#popular").innerHTML = products.filter((p) => p.home).map((p) => productCard(p)).join("");
}

function initProducts() {
  const category = categorii.find((c) => c.id === Number(params.get("categoryId")));
  const list = category ? products.filter((p) => p.categoryId === category.id) : products;
  const current = (active) => (active ? 'aria-current="page"' : "");

  if (category) document.title = `${category.denumire} | Vintage`;
  $("#title").textContent = category ? category.denumire : "Toate produsele";
  $("#count").textContent = productCount(list.length);
  $("#filters").innerHTML =
    `<li><a href="products.html" ${current(!category)}>Toate</a></li>` +
    categorii
      .map((c) => `<li><a data-cat="${c.id}" href="products.html?categoryId=${c.id}" ${current(c === category)}>${c.denumire}</a></li>`)
      .join("");
  $("#list").innerHTML = list.map((p) => productCard(p, "h2")).join("");
}

function initProduct() {
  const product = findProduct(Number(params.get("id")));
  const root = $("#product");

  if (!product) {
    root.innerHTML = `
      <div class="message">
        <h1>Nu am găsit acest produs</h1>
        <p>Este posibil ca linkul să fie greșit sau incomplet.</p>
        <a class="btn" href="products.html">Vezi toate produsele</a>
      </div>`;
    return;
  }

  const category = categorii.find((c) => c.id === product.categoryId);
  document.title = `${product.name} | Vintage`;
  root.innerHTML = `
    <nav class="crumbs" aria-label="Fir de navigare"><ol>
      <li><a href="categories.html">Produse</a></li>
      <li><a href="products.html?categoryId=${category.id}">${category.denumire}</a></li>
      <li aria-current="page">${product.name}</li>
    </ol></nav>
    <div class="product" data-cat="${category.id}">
      <div class="product-img"><img src="${imageUrl(product.image1)}" alt="${product.name}"></div>
      <div>
        <h1>${product.name}</h1>
        <p class="lead">${product.descriere}.</p>
        <p class="price product-price">${lei(product.pret1)} <span class="unit">/ ${unit(product.kg1)}</span></p>
        <div class="buy">${stepper(1, product.name, 1)}<button class="btn" type="button" id="buy">Adaugă în coș</button></div>
        <p class="hint">Livrare în 24-72 de ore. Gratuită la comenzi de peste ${FREE_SHIPPING_OVER} lei.</p>
      </div>
    </div>`;

  let count = 1;
  $(".stepper", root).addEventListener("click", (event) => {
    const button = event.target.closest("[data-step]");
    if (!button) return;
    count = Math.max(1, count + Number(button.dataset.step));
    $("output", root).textContent = count;
    $('[data-step="-1"]', root).disabled = count === 1;
  });
  $("#buy").addEventListener("click", () => addToCart(product.id, count));

  const related = products.filter((p) => p.categoryId === category.id && p !== product).slice(0, 4);
  $("#related").innerHTML = related.map((p) => productCard(p)).join("");
  $("#related-section").hidden = false;
}

function initCart() {
  const root = $("#cart");

  const cartLine = ({ id, count }) => {
    const p = findProduct(id);
    return `
      <li class="line" data-id="${id}" data-cat="${p.categoryId}">
        <div class="line-img"><img src="${imageUrl(p.image1)}" alt=""></div>
        <div><h2><a href="product.html?id=${id}">${p.name}</a></h2><p class="unit">${lei(p.pret1)} / ${unit(p.kg1)}</p></div>
        ${stepper(count, p.name, 1)}
        <p class="price line-total">${lei(p.pret1 * count)}</p>
        <button class="remove" type="button" aria-label="Șterge din coș: ${p.name}">${icon("trash")}</button>
      </li>`;
  };

  const render = () => {
    const items = getCart();
    if (!items.length) {
      root.innerHTML = `
        <div class="message">
          <img src="image/cookies4.png" alt="">
          <h1 tabindex="-1">Coșul este gol</h1>
          <p>Alegeți câteva dulciuri și le găsiți aici.</p>
          <a class="btn" href="categories.html">Deschide catalogul</a>
        </div>`;
      return;
    }

    const subtotal = items.reduce((sum, item) => sum + findProduct(item.id).pret1 * item.count, 0);
    const free = subtotal > FREE_SHIPPING_OVER;
    const shipping = free ? 0 : SHIPPING_PRICE;
    root.innerHTML = `
      <div class="page-head"><h1 tabindex="-1">Coșul dumneavoastră</h1></div>
      <div class="cart">
        <ul>${items.map(cartLine).join("")}</ul>
        <section class="summary" aria-labelledby="sum-title">
          <h2 id="sum-title">Total</h2>
          <div class="ship">
            <p id="ship-text">${free ? "Livrarea este gratuită pentru această comandă." : `Livrarea este gratuită la comenzi de peste ${FREE_SHIPPING_OVER} lei.`}</p>
            <progress max="${FREE_SHIPPING_OVER}" value="${Math.min(subtotal, FREE_SHIPPING_OVER)}" aria-labelledby="ship-text"></progress>
          </div>
          <dl>
            <div><dt>Subtotal</dt><dd>${lei(subtotal)}</dd></div>
            <div><dt>Livrare</dt><dd>${free ? "Gratis" : lei(shipping)}</dd></div>
            <div class="sum-total"><dt>Total</dt><dd>${lei(subtotal + shipping)}</dd></div>
          </dl>
          <button class="btn" type="button" id="order">Comandă acum</button>
        </section>
      </div>`;
  };

  root.addEventListener("click", (event) => {
    if (event.target.closest("#order")) {
      saveCart([]);
      location.href = "comanda.html";
      return;
    }

    const row = event.target.closest(".line");
    if (!row) return;
    const id = Number(row.dataset.id);
    const items = getCart();
    const step = event.target.closest("[data-step]");

    if (step) {
      const item = items.find((entry) => entry.id === id);
      item.count = Math.max(1, item.count + Number(step.dataset.step));
      saveCart(items);
      render();
      // Redesenarea pierde focalizarea: o punem înapoi pe același buton.
      const buttons = `.line[data-id="${id}"] [data-step`;
      ($(`${buttons}="${step.dataset.step}"]:not(:disabled)`) || $(`${buttons}="1"]`)).focus();
    } else if (event.target.closest(".remove")) {
      saveCart(items.filter((entry) => entry.id !== id));
      render();
      $("h1", root).focus();
      toast(`${findProduct(id).name}: șters din coș`, '<button type="button">Anulează</button>', () => {
        saveCart(items);
        render();
      });
    }
  });

  render();
}

function initContact() {
  const form = $("#contact-form");
  const fields = [...form.querySelectorAll("input, textarea")];

  const validate = (field) => {
    const error = $(`#${field.id}-error`);
    let message = "";
    if (!field.value.trim()) message = field.dataset.required;
    else if (field.validity.typeMismatch) message = "Verificați adresa de e-mail, de exemplu nume@exemplu.md.";
    error.textContent = message;
    error.hidden = !message;
    field.setAttribute("aria-invalid", String(Boolean(message)));
    return !message;
  };

  fields.forEach((field) => {
    field.addEventListener("blur", () => field.value && validate(field));
    field.addEventListener("input", () => field.getAttribute("aria-invalid") === "true" && validate(field));
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const invalid = fields.filter((field) => !validate(field));
    if (invalid.length) invalid[0].focus();
    // Site-ul nu are server: mesajul nu este trimis nicăieri.
    else location.href = "feedback.html";
  });
}

/* ---------- Pornire ---------- */

function initMenu() {
  const button = $(".menu-btn");
  const nav = $(".nav");
  const toggle = (open) => {
    nav.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
  };
  button.addEventListener("click", () => toggle(!nav.classList.contains("open")));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      toggle(false);
      button.focus();
    }
  });
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if (button) addToCart(Number(button.dataset.add));
});

// Notificarea rămâne pe ecran cât timp e sub cursor sau are focalizarea.
["mouseenter", "focusin"].forEach((type) => $(".toast").addEventListener(type, holdToast));
["mouseleave", "focusout"].forEach((type) => $(".toast").addEventListener(type, scheduleToast));

initMenu();
updateCartCount();
window.addEventListener("pageshow", (event) => event.persisted && location.reload());

const pages = { home: initHome, categories: initTins, products: initProducts, product: initProduct, cart: initCart, contact: initContact };
pages[document.body.dataset.page]?.();
