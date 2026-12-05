const CATEGORIES = [
  { id: "all", name: "All Items" },
  { id: "breads", name: "Artisan Breads" },
  { id: "pastries", name: "Morning Pastries" },
  { id: "cakes", name: "Celebration & Event Cakes" }
];

const PRODUCTS = [
  { id: "signature-sourdough", name: "Signature Country Sourdough", category: "breads", price: 9 },
  { id: "seeded-rye", name: "Seeded Rye & Caraway Loaf", category: "breads", price: 10 },
  { id: "garlic-focaccia", name: "Roasted Garlic & Rosemary Focaccia", category: "breads", price: 8.5, priceNote: "starting at" },
  { id: "french-baguette", name: "Traditional French Baguette", category: "breads", price: 5.5 },
  { id: "butter-croissant", name: "Classic Butter Croissant", category: "pastries", price: 4.25 },
  { id: "pain-au-chocolat", name: "Dark Chocolate Pain au Chocolat", category: "pastries", price: 4.75 },
  { id: "cardamom-bun", name: "Cardamom Morning Bun", category: "pastries", price: 4.5 },
  { id: "berry-danish", name: "Seasonal Berry Danish", category: "pastries", price: 5, priceNote: "starting at" },
  { id: "vanilla-berry-cake", name: "Vanilla Bean & Berry Layer Cake", category: "cakes", price: 42, priceNote: "starting at" },
  { id: "chocolate-espresso-cake", name: "Double Chocolate Espresso Cake", category: "cakes", price: 45, priceNote: "starting at" },
  { id: "lemon-almond-torte", name: "Lemon Almond Torte", category: "cakes", price: 38, priceNote: "starting at" },
  { id: "tiered-event-cake", name: "Custom Event Tiered Cakes", category: "cakes", price: 85, priceNote: "starting at" }
];

const STORAGE_KEYS = {
  order: "northStarPreOrder",
  category: "northStarProductCategory",
  contact: "northStarContactInfo"
};

const validators = {
  "customer-name": (field) => {
    const value = field.value.trim();
    if (!value) return "Please enter your name.";
    if (value.length < 2) return "Your name must be at least 2 characters long.";
    return "";
  },
  "customer-email": (field) => {
    const value = field.value.trim();
    if (!value) return "Please enter your email address.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address, such as you@example.com.";
    return "";
  },
  "request-type": (field) => field.value ? "" : "Please choose a request type.",
  "pickup-date": (field) => validatePickupDate(field),
  "item-details": (field) => {
    const value = field.value.trim();
    if (!value) return "Please describe the items or inquiry.";
    if (value.length < 5) return "Please enter at least 5 characters of detail.";
    return "";
  }
};

function readStoredValue(key, fallback) {
  try {
    const rawValue = window.localStorage.getItem(key);
    return rawValue === null ? fallback : JSON.parse(rawValue);
  } catch (error) {
    return fallback;
  }
}

function writeStoredValue(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    return false;
  }
  return true;
}

function removeStoredValue(key) {
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    return false;
  }
  return true;
}

function loadOrder() {
  const savedOrder = readStoredValue(STORAGE_KEYS.order, {});
  if (!savedOrder || typeof savedOrder !== "object" || Array.isArray(savedOrder)) return {};

  return Object.fromEntries(Object.entries(savedOrder).filter(([id, quantity]) => {
    return PRODUCTS.some((product) => product.id === id)
      && Number.isInteger(quantity)
      && quantity > 0
      && quantity <= 99;
  }));
}

let order = loadOrder();

function formatPrice(price) {
  return `$${price.toFixed(2)}`;
}

function getOrderQuantity() {
  return Object.values(order).reduce((total, quantity) => total + quantity, 0);
}

function updateNavigationCount() {
  document.querySelectorAll('nav a[href="contact.html"]').forEach((link) => {
    let count = link.querySelector(".preorder-count");
    if (!count) {
      count = document.createElement("span");
      count.className = "preorder-count";
      link.append(" ", count);
    }
    count.textContent = getOrderQuantity() ? `(${getOrderQuantity()})` : "";
    count.setAttribute("aria-label", `${getOrderQuantity()} items in your pre-order list`);
  });
}

function announceOrderChange(message) {
  const announcement = document.getElementById("preorder-announcement");
  if (announcement) announcement.textContent = message;
}

function saveOrder() {
  writeStoredValue(STORAGE_KEYS.order, order);
  updateNavigationCount();
  renderOrderPanel();
  updateProductButtons();
}

function addProduct(productId) {
  const product = PRODUCTS.find((item) => item.id === productId);
  if (!product) return;
  order[productId] = Math.min((order[productId] || 0) + 1, 99);
  saveOrder();
  announceOrderChange(`${product.name} added. ${order[productId]} in your list.`);
}

function renderOrderPanel() {
  const panel = document.getElementById("preorder-panel");
  const itemList = document.getElementById("preorder-items");
  if (!panel || !itemList) return;

  const emptyMessage = document.getElementById("preorder-empty");
  const total = document.getElementById("preorder-total");
  itemList.replaceChildren();

  const orderProducts = PRODUCTS.filter((product) => order[product.id]);
  if (emptyMessage) emptyMessage.hidden = orderProducts.length > 0;
  let orderTotal = 0;

  orderProducts.forEach((product) => {
    const quantity = order[product.id];
    const item = document.createElement("li");
    const summary = document.createElement("span");
    summary.textContent = `${product.name} - ${quantity} × ${product.priceNote ? `${product.priceNote} ` : ""}${formatPrice(product.price)} each`;
    item.append(summary);
    orderTotal += product.price * quantity;

    const controls = document.createElement("div");
    controls.className = "preorder-item-controls";
    controls.append(
      makeOrderButton("−", "quantity-button", `Decrease ${product.name} quantity`, "decrease", product.id),
      makeOrderButton("+", "quantity-button", `Increase ${product.name} quantity`, "increase", product.id),
      makeOrderButton("Remove", "remove-button", `Remove ${product.name} from your list`, "remove", product.id)
    );
    const quantityLabel = document.createElement("span");
    quantityLabel.textContent = `Quantity: ${quantity}`;
    controls.insertBefore(quantityLabel, controls.firstChild);
    item.append(controls);
    itemList.append(item);
  });

  if (total) {
    total.hidden = orderProducts.length === 0;
    total.textContent = `Estimated starting total: ${formatPrice(orderTotal)}`;
  }
  panel.hidden = false;
}

function makeOrderButton(label, className, accessibleName, action, productId) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.setAttribute("aria-label", accessibleName);
  button.dataset.action = action;
  button.dataset.productId = productId;
  return button;
}

function updateProductButtons() {
  document.querySelectorAll("main > section[data-category] li[data-product-id]").forEach((item) => {
    const product = PRODUCTS.find((candidate) => candidate.id === item.dataset.productId);
    if (!product) return;
    let button = item.querySelector(".product-add-button");
    if (!button) {
      button = document.createElement("button");
      button.type = "button";
      button.className = "product-add-button";
      button.dataset.action = "add";
      button.dataset.productId = product.id;
      item.append(button);
    }
    button.textContent = order[product.id] ? "Add another" : "Add to pre-order list";
    button.setAttribute("aria-label", `Add ${product.name} to your pre-order list`);
  });
}

function setupProductFilters() {
  const filterGroup = document.getElementById("product-filters");
  const productSections = Array.from(document.querySelectorAll("main > section[data-category]"));
  if (!filterGroup || productSections.length === 0) return;

  const savedCategory = readStoredValue(STORAGE_KEYS.category, "all");
  const currentCategory = CATEGORIES.some((category) => category.id === savedCategory) ? savedCategory : "all";
  CATEGORIES.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = category.name;
    button.dataset.category = category.id;
    button.setAttribute("aria-pressed", String(category.id === currentCategory));
    filterGroup.append(button);
  });
  filterGroup.hidden = false;
  applyCategoryFilter(currentCategory, false);

  filterGroup.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-category]");
    if (!button) return;
    applyCategoryFilter(button.dataset.category, true);
  });
}

function applyCategoryFilter(categoryId, shouldSave) {
  document.querySelectorAll("main > section[data-category]").forEach((section) => {
    section.hidden = categoryId !== "all" && section.dataset.category !== categoryId;
  });
  document.querySelectorAll("#product-filters button[data-category]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.category === categoryId));
  });
  if (shouldSave) writeStoredValue(STORAGE_KEYS.category, categoryId);
}

function setupOrderControls() {
  const panel = document.getElementById("preorder-panel");
  if (panel) {
    panel.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-action]");
      if (!button) return;
      const product = PRODUCTS.find((item) => item.id === button.dataset.productId);
      if (!product) return;

      if (button.dataset.action === "increase") {
        order[product.id] = Math.min(order[product.id] + 1, 99);
      } else if (button.dataset.action === "decrease") {
        order[product.id] -= 1;
        if (order[product.id] <= 0) delete order[product.id];
      } else if (button.dataset.action === "remove") {
        delete order[product.id];
      }
      saveOrder();
      announceOrderChange(`${product.name} quantity updated. ${order[product.id] || 0} in your list.`);
    });
  }

  const clearButton = document.getElementById("clear-preorder");
  if (clearButton) {
    clearButton.addEventListener("click", () => {
      order = {};
      saveOrder();
      announceOrderChange("Your pre-order list has been cleared.");
    });
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest('.product-add-button[data-action="add"]');
    if (button) addProduct(button.dataset.productId);
  });
}

function loadContactInfo() {
  const saved = readStoredValue(STORAGE_KEYS.contact, {});
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
  return {
    name: typeof saved.name === "string" ? saved.name : "",
    email: typeof saved.email === "string" ? saved.email : ""
  };
}

function setupContactPrefill() {
  const nameField = document.getElementById("customer-name");
  const emailField = document.getElementById("customer-email");
  const requestField = document.getElementById("request-type");
  const detailsField = document.getElementById("item-details");
  const note = document.getElementById("prefill-note");
  if (!nameField || !emailField || !requestField || !detailsField || !note) return;

  const savedContact = loadContactInfo();
  const prefilled = [];
  if (!nameField.value && savedContact.name) {
    nameField.value = savedContact.name;
    prefilled.push("your name");
  }
  if (!emailField.value && savedContact.email) {
    emailField.value = savedContact.email;
    prefilled.push("your email");
  }

  const orderProducts = PRODUCTS.filter((product) => order[product.id]);
  if (orderProducts.length > 0) {
    if (!detailsField.value.trim()) {
      detailsField.value = orderProducts.map((product) => `${order[product.id]} × ${product.name}`).join("\n");
      prefilled.push("your selected items");
    }
    if (!requestField.value) {
      const requestType = orderProducts.some((product) => product.category === "cakes") ? "event-cake" : "pre-order";
      requestField.value = requestType;
      prefilled.push(requestType === "event-cake" ? "event cake request type" : "pre-order request type");
    }
  }

  if (prefilled.length > 0) {
    note.textContent = `We filled in ${prefilled.join(", ")} from your saved information. You can edit any field before submitting.`;
    note.hidden = false;
  }
}

function parseLocalDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (date.getFullYear() !== Number(match[1]) || date.getMonth() !== Number(match[2]) - 1 || date.getDate() !== Number(match[3])) return null;
  return date;
}

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function firstEventPickupDate() {
  const deadline = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const candidate = new Date(deadline.getFullYear(), deadline.getMonth(), deadline.getDate());
  if (candidate.getTime() < deadline.getTime()) candidate.setDate(candidate.getDate() + 1);
  if (candidate.getDay() === 1) candidate.setDate(candidate.getDate() + 1);
  return candidate;
}

function validatePickupDate(field) {
  const value = field.value;
  if (!value) return "Please choose a preferred pickup date.";
  const date = parseLocalDate(value);
  if (!date) return "Enter a valid pickup date.";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date < today) return "The pickup date cannot be in the past.";
  if (date.getDay() === 1) return "The bakery is closed on Mondays. Choose another date.";
  const requestType = document.getElementById("request-type");
  if (requestType && requestType.value === "event-cake" && date < firstEventPickupDate()) {
    return "Event cake requests must be scheduled at least 48 hours ahead, on a day the bakery is open.";
  }
  return "";
}

function updatePickupMinimum() {
  const dateField = document.getElementById("pickup-date");
  if (!dateField) return;
  const requestType = document.getElementById("request-type");
  const minimum = requestType && requestType.value === "event-cake" ? firstEventPickupDate() : new Date();
  if (requestType && requestType.value !== "event-cake") minimum.setHours(0, 0, 0, 0);
  dateField.min = formatLocalDate(minimum);
}

function validateField(field) {
  const validator = validators[field.id];
  const errorMessage = validator ? validator(field) : "";
  const errorElement = document.getElementById(`${field.id}-error`);
  if (errorElement) errorElement.textContent = errorMessage;
  if (errorMessage) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
  return !errorMessage;
}

function setupContactForm() {
  const form = document.querySelector("form");
  if (!form) return;
  const fields = Object.keys(validators).map((id) => document.getElementById(id)).filter(Boolean);
  const touched = new Set();
  let submissionAttempted = false;
  const status = document.getElementById("form-status");

  updatePickupMinimum();
  setupContactPrefill();

  fields.forEach((field) => {
    field.addEventListener("blur", () => {
      touched.add(field.id);
      validateField(field);
    });
    field.addEventListener("input", () => {
      if (touched.has(field.id) || submissionAttempted) validateField(field);
      if (status) status.hidden = true;
      if (field.id === "request-type") updatePickupMinimum();
    });
    field.addEventListener("change", () => {
      if (touched.has(field.id) || submissionAttempted) validateField(field);
      if (field.id === "request-type") {
        updatePickupMinimum();
        const dateField = document.getElementById("pickup-date");
        if (dateField && (touched.has(dateField.id) || submissionAttempted)) validateField(dateField);
      }
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submissionAttempted = true;
    updatePickupMinimum();
    const invalidFields = fields.filter((field) => !validateField(field));
    if (invalidFields.length > 0) {
      if (status) status.hidden = true;
      invalidFields[0].focus();
      return;
    }

    const name = document.getElementById("customer-name").value.trim();
    const email = document.getElementById("customer-email").value.trim();
    writeStoredValue(STORAGE_KEYS.contact, { name, email });
    order = {};
    removeStoredValue(STORAGE_KEYS.order);
    updateNavigationCount();
    if (status) {
      status.textContent = "Thank you! Your request is ready for our bakery team. This demo form does not send data to a server.";
      status.hidden = false;
      status.focus();
    }
  });
}

updateNavigationCount();
setupProductFilters();
updateProductButtons();
renderOrderPanel();
setupOrderControls();
setupContactForm();