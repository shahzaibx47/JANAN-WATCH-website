/* ============================================================
   JANAN WATCH - static site engine (vanilla JavaScript)
   Cart, wishlist, catalog filters, product page, search,
   checkout and small UI behaviours.
   ============================================================ */
(function () {
  "use strict";

  var DB = window.JANAN_DB || {};
  var settings = DB.settings || {};
  var products = DB.products || [];
  var categories = (DB.categories || []).slice().sort(function (a, b) { return a.order - b.order; });
  var reviews = DB.reviews || [];
  var coupons = DB.coupons || [];

  var CART_KEY = "janan_cart_v1";
  var WISH_KEY = "janan_wishlist_v1";
  var ORDER_SEQ_KEY = "janan_order_seq";
  var SUBS_KEY = "janan_subscribers_v1";

  var SHIPPING_FEE = Number(settings.shippingFee || 0);
  var FREE_SHIPPING = Number(settings.freeShippingThreshold || 0);
  var WA_DIGITS = String(settings.whatsappNumber || "").replace(/[^\d]/g, "");

  /* ------------------------------------------------------------
     Icons (same stroke paths as the original design system)
     ------------------------------------------------------------ */
  var STROKE_PATHS = {
    "shield-check": ["M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z", "m9 11.5 2 2 4-4"],
    truck: ["M3 6h11v10H3z", "M14 9h4l3 3v4h-7", "M7 19a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2Z", "M18 19a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2Z"],
    headset: ["M4 14v-2a8 8 0 0 1 16 0v2", "M4 14h2a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5Z", "M20 14h-2a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-5Z", "M19 20v1a2 2 0 0 1-2 2h-3"],
    arrow: ["M4 12h15", "m13 6 6 6-6 6"],
    "arrow-left": ["M20 12H5", "m11 6-6 6 6 6"],
    search: ["M10.8 18a7.2 7.2 0 1 0 0-14.4 7.2 7.2 0 0 0 0 14.4Z", "m16.2 16.2 4.8 4.8"],
    heart: ["M12 20.5s-7.5-4.5-7.5-10a4.3 4.3 0 0 1 7.5-2.8 4.3 4.3 0 0 1 7.5 2.8c0 5.5-7.5 10-7.5 10Z"],
    bag: ["M6 8h12l1 12H5L6 8Z", "M9 8V6a3 3 0 0 1 6 0v2"],
    phone: ["M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4 5.2 2 2 0 0 1 6 3Z"],
    mail: ["M3 6h18v12H3z", "m3 7 9 6 9-6"],
    pin: ["M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z", "M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"],
    clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 7v5l3.5 2"],
    check: ["m4 12.5 5 5L20 6.5"],
    "check-circle": ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "m8 12 2.5 2.5L16 9"],
    close: ["M5 5l14 14", "M19 5 5 19"],
    plus: ["M12 5v14", "M5 12h14"],
    minus: ["M5 12h14"],
    trash: ["M4 7h16", "M10 4h4", "M6 7l1 13h10l1-13", "M10 11v5", "M14 11v5"],
    sparkle: ["M12 3v4", "M12 17v4", "M3 12h4", "M17 12h4", "m6.3 6.3 2.4 2.4", "m15.3 15.3 2.4 2.4", "m17.7 6.3-2.4 2.4", "m8.7 15.3-2.4 2.4"],
    alert: ["M12 3 2 21h20L12 3Z", "M12 9v5", "M12 17h.01"],
    zoom: ["M10.8 18a7.2 7.2 0 1 0 0-14.4 7.2 7.2 0 0 0 0 14.4Z", "m16.2 16.2 4.8 4.8", "M8 10.8h5.6", "M10.8 8v5.6"],
    package: ["M12 3 4 7v10l8 4 8-4V7l-8-4Z", "m4 7 8 4 8-4", "M12 11v10"],
    refresh: ["M20 12a8 8 0 1 1-2.3-5.6", "M20 4v4h-4"],
    filter: ["M4 5h16", "M7 12h10", "M10 19h4"],
    chevron: ["m9 6 6 6-6 6"],
    watch: ["M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z", "M9 3h6l1 3H8l1-3Z", "M9 21h6l1-3H8l1 3Z", "M12 9v3l2 1"],
    message: ["M21 12a8 8 0 0 1-11.6 7.2L4 21l1.8-5.4A8 8 0 1 1 21 12Z"],
    x: ["M5 5l14 14", "M19 5 5 19"]
  };

  function icon(name, size, className) {
    var paths = STROKE_PATHS[name] || [];
    var svg = '<svg width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
    if (className) svg += ' class="' + className + '"';
    svg += ">" + paths.map(function (d) { return '<path d="' + d + '"></path>'; }).join("") + "</svg>";
    return svg;
  }

  function starIcon(size, filled) {
    return '<svg width="' + (size || 11) + '" height="' + (size || 11) + '" viewBox="0 0 24 24" fill="' +
      (filled ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="1.4" aria-hidden="true"' +
      (filled ? "" : ' class="is-empty"') + '><path d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9 2.9-6Z"></path></svg>';
  }

  function starsHTML(rating, size) {
    var out = '<span class="p-stars" aria-label="Rated ' + rating + ' out of 5">';
    for (var i = 1; i <= 5; i++) out += starIcon(size || 11, i <= Math.round(rating));
    return out + "</span>";
  }

  var WA_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6.1-.1.3-.4.5-.5.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5 0-.2-.7-1.7-.9-2.3-.2-.5-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.8 0 1.7 1.2 3.3 1.4 3.5.2.2 2.3 3.6 5.7 5 .8.3 1.4.5 1.9.6.8.2 1.5.2 2.1.1.6-.1 1.8-.7 2.1-1.4.3-.7.3-1.4.2-1.5-.1-.2-.3-.2-.6-.4ZM12 21.5a9.5 9.5 0 0 1-4.8-1.3L3 21.5l1.4-4.1A9.5 9.5 0 1 1 12 21.5ZM12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 1.9.5 3.6 1.4 5.1L1 23l6-1.8c1.5.8 3.2 1.3 5 1.3 5.8 0 10.5-4.7 10.5-10.5S17.8 1.5 12 1.5Z"></path></svg>';

  /* ------------------------------------------------------------
     Helpers
     ------------------------------------------------------------ */
  var priceFormatter = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
  function formatPrice(value) { return "Rs " + priceFormatter.format(Number(value) || 0); }
  function formatDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso || "";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }
  function discountPercent(price, salePrice) {
    if (!salePrice || salePrice >= price) return null;
    return Math.round(((price - salePrice) / price) * 100);
  }
  function asset(path) { return String(path || "").replace(/^\/+/, ""); }
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function param(name) { return new URLSearchParams(location.search).get(name) || ""; }
  function waLink(message) {
    return "https://wa.me/" + WA_DIGITS + (message ? "?text=" + encodeURIComponent(message) : "");
  }
  function readLS(key) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : []; }
    catch (e) { return []; }
  }
  function writeLS(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
  }

  /* ------------------------------------------------------------
     Ratings
     ------------------------------------------------------------ */
  function ratingFor(productId) {
    var list = reviews.filter(function (r) { return r.productId === productId && r.approved; });
    if (!list.length) return { rating: 0, reviewCount: 0 };
    var sum = list.reduce(function (acc, r) { return acc + Number(r.rating || 0); }, 0);
    return { rating: Math.round((sum / list.length) * 10) / 10, reviewCount: list.length };
  }

  function rated(p) {
    var r = ratingFor(p.id);
    var cat = categories.filter(function (c) { return c.id === p.categoryId; })[0];
    return Object.assign({}, p, {
      rating: r.rating,
      reviewCount: r.reviewCount,
      categoryName: cat ? cat.name : "Watches",
      categorySlug: cat ? cat.slug : "watches"
    });
  }

  var ratedProducts = products.filter(function (p) { return p.status === "published"; }).map(rated);

  function approvedReviews(productId) {
    return reviews.filter(function (r) { return r.productId === productId && r.approved; })
      .sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
  }

  function relatedProducts(product, limit) {
    var all = ratedProducts.filter(function (p) { return p.id !== product.id; });
    function score(p) {
      var s = p.categoryId === product.categoryId ? 3 : 0;
      s += p.tags.filter(function (t) { return product.tags.indexOf(t) !== -1; }).length;
      if (p.bestSeller) s += 0.5;
      return s;
    }
    return all.sort(function (a, b) { return score(b) - score(a); }).slice(0, limit || 4);
  }

  /* ------------------------------------------------------------
     Toasts
     ------------------------------------------------------------ */
  var toastStack = document.querySelector(".toast-stack");
  function toast(message, variant) {
    variant = variant || "default";
    if (!toastStack) { toastStack = document.createElement("div"); toastStack.className = "toast-stack"; toastStack.setAttribute("role", "status"); toastStack.setAttribute("aria-live", "polite"); document.body.appendChild(toastStack); }
    var el = document.createElement("div");
    el.className = "toast toast-" + variant;
    var name = variant === "success" ? "check-circle" : variant === "error" ? "alert" : "sparkle";
    el.innerHTML = icon(name, 17) + "<span>" + esc(message) + "</span>";
    toastStack.appendChild(el);
    while (toastStack.children.length > 3) toastStack.removeChild(toastStack.firstChild);
    setTimeout(function () { el.classList.add("is-leaving"); }, 3200);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3500);
  }

  /* ------------------------------------------------------------
     Analytics (dataLayer ready)
     ------------------------------------------------------------ */
  window.dataLayer = window.dataLayer || [];
  function track(event, payload) {
    try { window.dataLayer.push(Object.assign({ event: event }, payload || {})); } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------
     Cart + wishlist state
     ------------------------------------------------------------ */
  var cart = readLS(CART_KEY).filter(function (i) { return i && i.productId && Number(i.qty) > 0; });
  var wishlist = readLS(WISH_KEY).filter(function (i) { return i && i.productId; });

  function saveCart() { writeLS(CART_KEY, cart); syncBadges(); }
  function saveWishlist() { writeLS(WISH_KEY, wishlist); syncBadges(); }

  function cartCount() { return cart.reduce(function (n, i) { return n + Number(i.qty || 0); }, 0); }
  function subtotal() { return cart.reduce(function (n, i) { return n + Number(i.price || 0) * Number(i.qty || 0); }, 0); }

  function addToCart(item, qty) {
    qty = Math.max(1, Number(qty) || 1);
    var existing = cart.filter(function (i) { return i.productId === item.productId; })[0];
    if (existing) {
      existing.qty = Math.max(1, Math.min(Number(existing.stock) || 99, Number(existing.qty) + qty));
      cart = cart.map(function (i) { return i.productId === item.productId ? existing : i; });
    } else {
      cart.push({
        productId: item.productId, slug: item.slug, name: item.name, price: Number(item.price),
        image: item.image, sku: item.sku, stock: Number(item.stock) || 0,
        qty: Math.max(1, Math.min(Number(item.stock) || 99, qty))
      });
    }
    saveCart();
    toast(item.name + " added to your cart", "success");
    track("add_to_cart", { product: item.name, price: Number(item.price), quantity: qty, currency: "PKR" });
  }

  function setCartQty(productId, qty) {
    cart = cart.map(function (i) {
      if (i.productId !== productId) return i;
      return Object.assign({}, i, { qty: Math.max(1, Math.min(Number(i.stock) || 99, qty)) });
    });
    saveCart();
  }

  function removeFromCart(productId) {
    cart = cart.filter(function (i) { return i.productId !== productId; });
    saveCart();
  }

  function clearCart() { cart = []; saveCart(); }

  function inWishlist(productId) { return wishlist.some(function (w) { return w.productId === productId; }); }

  function toggleWishlist(item) {
    var exists = inWishlist(item.productId);
    if (exists) wishlist = wishlist.filter(function (w) { return w.productId !== item.productId; });
    else wishlist.push({ productId: item.productId, slug: item.slug, name: item.name, price: Number(item.price), image: item.image });
    saveWishlist();
    toast(exists ? "Removed from your wishlist" : "Saved to your wishlist");
    track(exists ? "wishlist_removed" : "wishlist_added", { product: item.name });
    syncWishButtons(item.productId);
    if (document.querySelector("[data-wishlist-root]")) renderWishlistPage();
  }

  function syncWishButtons(productId) {
    var saved = inWishlist(productId);
    document.querySelectorAll('[data-wish="' + productId + '"]').forEach(function (btn) {
      btn.classList.toggle("is-active", saved);
      btn.setAttribute("aria-pressed", saved ? "true" : "false");
      if (btn.hasAttribute("data-wish-label")) btn.innerHTML = icon("heart", 16) + " " + (saved ? "Saved" : "Wishlist");
      var label = saved ? "Remove from wishlist" : "Save to wishlist";
      btn.setAttribute("aria-label", label);
    });
  }

  function syncBadges() {
    var count = cartCount();
    document.querySelectorAll("[data-cart-count]").forEach(function (el) {
      el.textContent = count;
      el.hidden = count === 0;
    });
    document.querySelectorAll("[data-wish-count]").forEach(function (el) {
      el.textContent = wishlist.length;
      el.hidden = wishlist.length === 0;
    });
    document.querySelectorAll("[data-cart-label]").forEach(function (el) {
      el.textContent = count > 0 ? "(" + count + ")" : "";
    });
    document.querySelectorAll("[data-cart-aria]").forEach(function (el) {
      el.setAttribute("aria-label", "Cart, " + count + " items");
    });
  }

  /* ------------------------------------------------------------
     Product card + search result markup
     ------------------------------------------------------------ */
  function productLink(slug) { return "product.html?id=" + encodeURIComponent(slug); }

  function cardHTML(p) {
    var price = p.salePrice != null ? p.salePrice : p.price;
    var discount = discountPercent(p.price, p.salePrice);
    var wished = inWishlist(p.id);
    var out = '<article class="p-card' + (p.bestSeller ? " has-best" : "") + '" data-js-card>';
    out += '<div class="p-media">';
    out += '<a href="' + productLink(p.slug) + '" aria-label="View ' + esc(p.name) + '">';
    out += '<img class="fill-img" src="' + asset(p.images[0]) + '" alt="' + esc(p.name + " — " + p.shortDescription) + '" loading="lazy">';
    out += "</a>";
    out += '<div class="p-badges">';
    if (discount) out += '<span class="p-badge sale">-' + discount + "%</span>";
    if (p.newArrival) out += '<span class="p-badge">New</span>';
    out += "</div>";
    if (p.bestSeller) out += '<span class="p-badge best">Best Seller</span>';
    out += '<button type="button" class="p-wish' + (wished ? " is-active" : "") + '" data-wish="' + p.id + '" aria-pressed="' + (wished ? "true" : "false") + '" aria-label="' + (wished ? "Remove from wishlist" : "Save to wishlist") + '">' + icon("heart", 20) + "</button>";
    out += "</div>";
    out += '<div class="p-body">';
    out += '<span class="p-cat">' + esc(p.categoryName) + "</span>";
    out += '<h3 class="p-name"><a href="' + productLink(p.slug) + '">' + esc(p.name) + "</a></h3>";
    if (p.reviewCount > 0) out += '<div class="p-rating">' + starsHTML(p.rating) + "<span>(" + p.reviewCount + ")</span></div>";
    else out += '<div class="p-rating"><span>New piece</span></div>';
    out += '<div class="p-price-row"><span class="p-price">' + formatPrice(price) + "</span>";
    if (p.salePrice != null) out += '<span class="p-old">' + formatPrice(p.price) + "</span>";
    out += "</div>";
    out += '<div class="p-actions">';
    out += '<a href="' + productLink(p.slug) + '" class="p-view">' + icon("arrow", 20) + "<span>View Details</span></a>";
    out += '<button type="button" class="p-add" data-add="' + p.id + '" data-qty="1" aria-label="Add ' + esc(p.name) + ' to cart"' + (p.stock <= 0 ? " disabled" : "") + ">" + icon(p.stock > 0 ? "bag" : "alert", 20) + "</button>";
    out += "</div></div></article>";
    return out;
  }

  function searchResultHTML(p) {
    var price = p.salePrice != null ? p.salePrice : p.price;
    return '<a href="' + productLink(p.slug) + '" class="search-result">' +
      '<span class="search-result-img"><img src="' + asset(p.images[0]) + '" alt="" width="50" height="50" loading="lazy"></span>' +
      "<span><span class=\"search-result-name\">" + esc(p.name) + "</span>" +
      '<span class="search-result-meta">' + esc(p.categoryName) + "</span></span>" +
      '<span class="search-result-price">' + formatPrice(price) + "</span></a>";
  }

  function findProduct(identifier) {
    if (!identifier) return null;
    return ratedProducts.filter(function (p) { return p.slug === identifier || p.id === identifier; })[0] || null;
  }

  /* ------------------------------------------------------------
     Catalog querying (ported from lib/catalog.ts)
     ------------------------------------------------------------ */
  var PRICE_RANGES = {
    "under-4500": [0, 4499],
    "4500-5999": [4500, 5999],
    "6000-7999": [6000, 7999],
    "over-8000": [8000, Number.MAX_SAFE_INTEGER]
  };
  var COLOR_MATCHERS = {
    black: ["black", "noir", "gunmetal"],
    blue: ["blue", "navy", "cobalt"],
    green: ["green", "emerald"],
    gold: ["gold", "champagne"],
    silver: ["silver", "steel", "white"],
    brown: ["brown", "tan"],
    rose: ["rose"]
  };

  function matchesColors(p, selected) {
    if (!selected.length) return true;
    var dial = String(p.specs.dialColor || "").toLowerCase();
    var strapColor = String(p.specs.strapColor || "").toLowerCase();
    var caseMaterial = String(p.specs.caseMaterial || "").toLowerCase();
    return selected.some(function (color) {
      return (COLOR_MATCHERS[color] || [color]).some(function (needle) {
        return dial.indexOf(needle) !== -1 || strapColor.indexOf(needle) !== -1 || caseMaterial.indexOf(needle) !== -1;
      });
    });
  }

  function matchesStrap(p, selected) {
    if (!selected.length) return true;
    var strap = String(p.specs.strapMaterial || "").toLowerCase();
    return selected.some(function (s) {
      return s === "leather" ? strap.indexOf("leather") !== -1
        : s === "rubber" ? strap.indexOf("rubber") !== -1
        : strap.indexOf("steel") !== -1;
    });
  }

  function listParam(params, key) {
    return String(params.get(key) || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function queryProducts(params, perPage) {
    perPage = perPage || 9;
    var page = Math.max(1, Number(params.get("page") || 1) || 1);
    var items = ratedProducts.slice();
    var term = String(params.get("q") || "").trim().toLowerCase();

    if (term) {
      items = items.filter(function (p) {
        return [p.name, p.sku, p.shortDescription, p.categoryName, p.tags.join(" "), p.specs.model || ""]
          .join(" ").toLowerCase().indexOf(term) !== -1;
      });
    }
    var cats = listParam(params, "category");
    if (cats.length) items = items.filter(function (p) {
      if (cats.indexOf(p.categorySlug) !== -1) return true;
      if (cats.indexOf("men") !== -1 && String(p.specs.gender || "").toLowerCase() === "men") return true;
      if (cats.indexOf("women") !== -1 && String(p.specs.gender || "").toLowerCase() === "women") return true;
      if (cats.indexOf("couple") !== -1) return true;
      return false;
    });

    var priceKey = params.get("price");
    if (priceKey && PRICE_RANGES[priceKey]) {
      var range = PRICE_RANGES[priceKey];
      items = items.filter(function (p) {
        var price = p.salePrice != null ? p.salePrice : p.price;
        return price >= range[0] && price <= range[1];
      });
    }

    var colors = listParam(params, "color");
    if (colors.length) items = items.filter(function (p) { return matchesColors(p, colors); });

    var straps = listParam(params, "strap");
    if (straps.length) items = items.filter(function (p) { return matchesStrap(p, straps); });

    var movement = params.get("movement");
    if (movement) items = items.filter(function (p) { return String(p.specs.movement || "").toLowerCase().indexOf(movement.toLowerCase()) !== -1; });

    if (params.get("availability") === "in-stock") items = items.filter(function (p) { return p.stock > 0; });

    var minRating = Number(params.get("rating") || 0);
    if (minRating) items = items.filter(function (p) { return p.rating >= minRating; });

    var flag = params.get("flag");
    if (flag === "new") items = items.filter(function (p) { return p.newArrival; });
    if (flag === "best") items = items.filter(function (p) { return p.bestSeller; });

    var sort = params.get("sort") || "featured";
    switch (sort) {
      case "newest": items.sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); }); break;
      case "price-asc": items.sort(function (a, b) { return (a.salePrice != null ? a.salePrice : a.price) - (b.salePrice != null ? b.salePrice : b.price); }); break;
      case "price-desc": items.sort(function (a, b) { return (b.salePrice != null ? b.salePrice : b.price) - (a.salePrice != null ? a.salePrice : a.price); }); break;
      case "best-selling": items.sort(function (a, b) { return Number(b.bestSeller) - Number(a.bestSeller); }); break;
      case "top-rated": items.sort(function (a, b) { return b.rating - a.rating; }); break;
      default: items.sort(function (a, b) { return Number(b.featured) - Number(a.featured) || new Date(b.createdAt) - new Date(a.createdAt); });
    }

    var total = items.length;
    var start = (page - 1) * perPage;
    return { items: items.slice(start, start + perPage), total: total, page: page, pages: Math.max(1, Math.ceil(total / perPage)), perPage: perPage };
  }

  /* ------------------------------------------------------------
     Header, drawer, search overlay
     ------------------------------------------------------------ */
  function initHeader() {
    var header = document.querySelector(".site-header");
    if (header) {
      var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 12); };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    var drawer = document.querySelector(".mobile-drawer");
    var backdrop = document.querySelector(".drawer-backdrop");
    var overlay = document.querySelector(".search-overlay");
    var searchInput = overlay ? overlay.querySelector("input[type=search]") : null;

    function setBodyLock() {
      var locked = (drawer && drawer.classList.contains("is-open")) || (overlay && overlay.classList.contains("is-open"));
      document.body.style.overflow = locked ? "hidden" : "";
    }
    function openMenu() { if (drawer) { drawer.classList.add("is-open"); drawer.setAttribute("aria-hidden", "false"); } if (backdrop) backdrop.classList.add("is-open"); setBodyLock(); }
    function closeMenu() { if (drawer) { drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true"); } if (backdrop) backdrop.classList.remove("is-open"); setBodyLock(); }
    function openSearch() {
      if (!overlay) return;
      overlay.classList.add("is-open");
      setBodyLock();
      setTimeout(function () { if (searchInput) searchInput.focus(); }, 80);
      track("search_opened", {});
    }
    function closeSearch() { if (overlay) overlay.classList.remove("is-open"); setBodyLock(); }
    window.__jananOpenSearch = openSearch;

    document.querySelectorAll("[data-open-menu]").forEach(function (b) { b.addEventListener("click", openMenu); });
    document.querySelectorAll("[data-close-menu]").forEach(function (b) { b.addEventListener("click", closeMenu); });
    document.querySelectorAll("[data-open-search]").forEach(function (b) {
      b.addEventListener("click", function () { closeMenu(); openSearch(); });
    });
    if (backdrop) backdrop.addEventListener("click", closeMenu);
    if (drawer) drawer.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });

    if (overlay) {
      var closeBtns = overlay.querySelectorAll("[data-close-search]");
      closeBtns.forEach(function (b) { b.addEventListener("click", closeSearch); });
      overlay.addEventListener("click", function (e) { if (e.target === overlay) closeSearch(); });

      var resultsEl = overlay.querySelector(".search-results");
      var hintBlock = overlay.querySelector("[data-search-hint]");
      var form = overlay.querySelector("form");
      var lastTerm = "";

      function runSearch() {
        var term = String(searchInput.value || "").trim();
        if (term === lastTerm) return;
        lastTerm = term;
        if (term.length < 2) {
          if (resultsEl) resultsEl.innerHTML = "";
          if (hintBlock) hintBlock.hidden = false;
          return;
        }
        if (hintBlock) hintBlock.hidden = true;
        var lower = term.toLowerCase();
        var found = ratedProducts.filter(function (p) {
          return [p.name, p.sku, p.shortDescription, p.categoryName, p.tags.join(" "), p.specs.model || ""]
            .join(" ").toLowerCase().indexOf(lower) !== -1;
        }).slice(0, 6);
        if (resultsEl) {
          resultsEl.innerHTML = found.length
            ? found.map(searchResultHTML).join("")
            : '<p class="search-empty">No watches found for “' + esc(term) + '”. Try a different name or category.</p>';
        }
      }
      if (searchInput) searchInput.addEventListener("input", runSearch);
      overlay.querySelectorAll("[data-search-term]").forEach(function (chip) {
        chip.addEventListener("click", function () {
          if (!searchInput) return;
          searchInput.value = chip.getAttribute("data-search-term");
          lastTerm = "";
          runSearch();
          searchInput.focus();
        });
      });
      if (form) {
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          var term = String(searchInput.value || "").trim();
          if (!term) return;
          track("search_performed", { query: term, location: "overlay" });
          location.href = "search.html?q=" + encodeURIComponent(term);
        });
      }
      var browseAll = overlay.querySelector("[data-search-browse]");
      if (browseAll) {
        browseAll.addEventListener("click", function (e) {
          var term = String(searchInput.value || "").trim();
          if (term) { e.preventDefault(); location.href = "search.html?q=" + encodeURIComponent(term); }
        });
      }
    }

    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (window.__jananOpenSearch) window.__jananOpenSearch();
      }
      if (e.key === "Escape") { closeSearch(); closeMenu(); }
    });
  }

  /* ------------------------------------------------------------
     Settings hydration (WhatsApp numbers, contact links)
     ------------------------------------------------------------ */
  function initSettingsLinks() {
    document.querySelectorAll("[data-wa]").forEach(function (a) {
      var msg = a.getAttribute("data-wa-msg") || "";
      a.href = waLink(msg);
    });
    var values = { phone: settings.phone, email: settings.email, hours: settings.hours, location: settings.location };
    Object.keys(values).forEach(function (key) {
      document.querySelectorAll('[data-setting="' + key + '"]').forEach(function (el) {
        if (values[key]) el.textContent = values[key];
      });
    });
    if (settings.phone) {
      document.querySelectorAll("[data-setting-tel]").forEach(function (a) { a.href = "tel:" + String(settings.phone).replace(/\s/g, ""); });
    }
    if (settings.email) {
      document.querySelectorAll("[data-setting-mail]").forEach(function (a) { a.href = "mailto:" + settings.email; });
    }
    var socials = settings.socials || {};
    Object.keys(socials).forEach(function (key) {
      document.querySelectorAll('[data-social="' + key + '"]').forEach(function (a) { a.href = socials[key]; });
    });
    document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  /* ------------------------------------------------------------
     Reveal-on-scroll
     ------------------------------------------------------------ */
  function initReveal() {
    var nodes = document.querySelectorAll(".reveal");
    if (!nodes.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nodes.forEach(function (n) { n.classList.add("is-visible"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    nodes.forEach(function (n) { observer.observe(n); });
  }

  /* ------------------------------------------------------------
     Hero carousel
     ------------------------------------------------------------ */
  function initHero() {
    var hero = document.querySelector(".hero");
    if (!hero) return;
    var slides = hero.querySelectorAll(".hero-slide");
    var dots = hero.querySelectorAll(".hero-dot");
    if (slides.length < 2) return;
    var index = 0;
    var paused = false;
    var timer = null;

    function show(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) {
        s.classList.toggle("is-active", n === index);
        s.setAttribute("aria-hidden", n === index ? "false" : "true");
      });
      dots.forEach(function (d, n) {
        d.classList.toggle("is-active", n === index);
        d.setAttribute("aria-selected", n === index ? "true" : "false");
      });
    }
    function start() {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      timer = setInterval(function () { if (!paused) show(index + 1); }, 7500);
    }
    dots.forEach(function (d, n) { d.addEventListener("click", function () { show(n); }); });
    hero.addEventListener("mouseenter", function () { paused = true; });
    hero.addEventListener("mouseleave", function () { paused = false; });
    hero.addEventListener("focusin", function () { paused = true; });
    hero.addEventListener("focusout", function () { paused = false; });
    show(0);
    start();
  }

  /* ------------------------------------------------------------
     Home grids
     ------------------------------------------------------------ */
  function initHome() {
    var featuredEl = document.querySelector("[data-featured-grid]");
    if (featuredEl) {
      var featured = ratedProducts.filter(function (p) { return p.featured; }).slice(0, 4);
      featuredEl.querySelectorAll("[data-js-card]").forEach(function (n) { n.remove(); });
      featuredEl.insertAdjacentHTML("afterbegin", featured.map(function (p) { return cardHTML(p); }).join(""));
    }
    var freshEl = document.querySelector("[data-home-new]");
    if (freshEl) {
      freshEl.innerHTML = ratedProducts.filter(function (p) { return p.newArrival; })
        .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); })
        .slice(0, 4).map(function (p) { return cardHTML(p); }).join("");
    }
    var bestEl = document.querySelector("[data-home-best]");
    if (bestEl) {
      bestEl.innerHTML = ratedProducts.filter(function (p) { return p.bestSeller; })
        .sort(function (a, b) { return b.reviewCount - a.reviewCount; })
        .slice(0, 3).map(function (p) { return cardHTML(p); }).join("");
    }
  }

  /* ------------------------------------------------------------
     Catalogue page
     ------------------------------------------------------------ */
  var FILTER_LABELS = {
    category: "Category", price: "Price", color: "Colour", strap: "Strap",
    movement: "Movement", availability: "Availability", rating: "Rating", flag: "Collection", q: "Search"
  };
  var VALUE_LABELS = {
    "under-4500": "Under Rs 4,500", "4500-5999": "Rs 4,500 – 5,999",
    "6000-7999": "Rs 6,000 – 7,999", "over-8000": "Rs 8,000 & above",
    "in-stock": "In stock", "new": "New arrivals", "best": "Best sellers",
    "quartz": "Quartz", "automatic": "Automatic", "4": "4.0 & above", "4.5": "4.5 & above"
  };

  function updateURL(paramName, value, multi) {
    var params = new URLSearchParams(location.search);
    if (multi) {
      var current = listParam(params, paramName);
      var next = current.indexOf(value) !== -1
        ? current.filter(function (v) { return v !== value; })
        : current.concat(value);
      if (next.length) params.set(paramName, next.join(",")); else params.delete(paramName);
    } else {
      if (params.get(paramName) === value) params.delete(paramName); else params.set(paramName, value);
    }
    params.delete("page");
    var qs = params.toString();
    location.href = "watches.html" + (qs ? "?" + qs : "");
  }

  function initCatalog() {
    var root = document.querySelector("[data-catalog]");
    if (!root) return;
    var params = new URLSearchParams(location.search);
    var grid = root.querySelector("[data-product-grid]");
    var countEl = root.querySelector("[data-catalog-count]");
    var chipsEl = root.querySelector("[data-active-filters]");
    var pagerEl = root.querySelector("[data-pagination]");
    var emptyEl = root.querySelector("[data-catalog-empty]");
    var result = queryProducts(params, 9);

    if (grid) grid.innerHTML = result.items.map(function (p) { return cardHTML(p); }).join("");
    if (emptyEl) emptyEl.hidden = result.items.length !== 0;
    if (grid) grid.style.display = result.items.length ? "" : "none";

    if (countEl) {
      var q = params.get("q");
      countEl.innerHTML = "<strong>" + result.total + "</strong> " + (result.total === 1 ? "watch" : "watches") +
        (q ? ' for “' + esc(q) + '”' : "");
    }

    // chips
    if (chipsEl) {
      var chips = [];
      var sp = new URLSearchParams(location.search);
      if (params.get("q")) chips.push({ label: 'Search: "' + params.get("q") + '"', key: "q", value: params.get("q") });
      ["category", "color", "strap"].forEach(function (key) {
        listParam(sp, key).forEach(function (val) {
          var label = key === "category"
            ? (categories.filter(function (c) { return c.slug === val; })[0] || {}).name || val
            : VALUE_LABELS[val] || val;
          chips.push({ label: (FILTER_LABELS[key] || key) + ": " + label, key: key, value: val, multi: true });
        });
      });
      ["price", "movement", "availability", "rating", "flag"].forEach(function (key) {
        if (params.get(key)) chips.push({ label: (FILTER_LABELS[key] || key) + ": " + (VALUE_LABELS[params.get(key)] || params.get(key)), key: key, value: params.get(key) });
      });
      if (chips.length) {
        var html = chips.map(function (chip) {
          var next = new URLSearchParams(location.search);
          if (chip.multi) {
            var vals = listParam(next, chip.key).filter(function (v) { return v !== chip.value; });
            if (vals.length) next.set(chip.key, vals.join(",")); else next.delete(chip.key);
          } else {
            next.delete(chip.key);
          }
          next.delete("page");
          return '<a href="watches.html?' + esc(next.toString()) + '" class="chip">' + esc(chip.label) +
            '<span aria-hidden="true">' + icon("close", 20) + "</span></a>";
        }).join("");
        html += '<a href="watches.html" class="chip" style="border-color:var(--line);color:var(--muted)">Clear all</a>';
        chipsEl.innerHTML = html;
        chipsEl.hidden = false;
      } else {
        chipsEl.innerHTML = "";
        chipsEl.hidden = true;
      }
    }

    // pagination
    if (pagerEl) {
      if (result.pages > 1) {
        var base = new URLSearchParams(location.search);
        base.delete("page");
        function pageHref(p) {
          var next = new URLSearchParams(base.toString());
          if (p > 1) next.set("page", String(p));
          var qs = next.toString();
          return "watches.html" + (qs ? "?" + qs : "");
        }
        var html = '<a href="' + pageHref(Math.max(1, result.page - 1)) + '" class="page-btn" aria-label="Previous page">' + icon("arrow-left", 14) + "</a>";
        for (var p = 1; p <= result.pages; p++) {
          html += '<a href="' + pageHref(p) + '" class="page-btn' + (p === result.page ? " is-active" : "") + '"' + (p === result.page ? ' aria-current="page"' : "") + ">" + p + "</a>";
        }
        html += '<a href="' + pageHref(Math.min(result.pages, result.page + 1)) + '" class="page-btn" aria-label="Next page">' + icon("arrow", 14) + "</a>";
        pagerEl.innerHTML = html;
        pagerEl.hidden = false;
      } else {
        pagerEl.innerHTML = "";
        pagerEl.hidden = true;
      }
    }

    // sync filter inputs with URL
    root.querySelectorAll("[data-filter]").forEach(function (input) {
      var key = input.getAttribute("data-filter");
      var value = input.getAttribute("data-value");
      var type = input.getAttribute("data-type");
      input.checked = type === "multi" ? listParam(params, key).indexOf(value) !== -1 : params.get(key) === value;
      input.addEventListener("change", function () { updateURL(key, value, type === "multi"); });
    });

    var sortSelect = root.querySelector("[data-sort-select]");
    if (sortSelect) {
      sortSelect.value = params.get("sort") || "featured";
      sortSelect.addEventListener("change", function () {
        var next = new URLSearchParams(location.search);
        if (sortSelect.value === "featured") next.delete("sort"); else next.set("sort", sortSelect.value);
        next.delete("page");
        var qs = next.toString();
        location.href = "watches.html" + (qs ? "?" + qs : "");
      });
    }

    // mobile filter drawer
    var filters = root.querySelector(".filters");
    var filterBackdrop = document.querySelector(".filter-backdrop");
    var toggle = document.querySelector("[data-open-filters]");
    if (toggle && filters) {
      toggle.addEventListener("click", function () {
        filters.classList.add("is-open");
        if (filterBackdrop) filterBackdrop.hidden = false;
        document.body.style.overflow = "hidden";
      });
    }
    function closeFilters() {
      if (filters) filters.classList.remove("is-open");
      if (filterBackdrop) filterBackdrop.hidden = true;
      document.body.style.overflow = "";
    }
    document.querySelectorAll("[data-close-filters]").forEach(function (b) { b.addEventListener("click", closeFilters); });
    if (filterBackdrop) filterBackdrop.addEventListener("click", closeFilters);
  }

  /* ------------------------------------------------------------
     Product detail page
     ------------------------------------------------------------ */
  function specLabel(key) {
    var label = key.replace(/([A-Z])/g, " $1");
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  function specRowsHTML(specs) {
    return Object.keys(specs).filter(function (k) { return specs[k]; }).map(function (key) {
      return '<div class="spec-row"><span>' + esc(specLabel(key)) + "</span><span>" + esc(specs[key]) + "</span></div>";
    }).join("");
  }

  function productInfoHTML(p) {
    var price = p.salePrice != null ? p.salePrice : p.price;
    var discount = discountPercent(p.price, p.salePrice);
    var inStock = p.stock > 0;
    var lowStock = inStock && p.stock <= 5;
    var mainKeys = ["model", "movement", "caseMaterial", "caseSize", "dialColor", "strapMaterial", "waterResistance", "glass"]
      .filter(function (k) { return p.specs[k]; }).slice(0, 7);

    var html = '<div class="pdp-info">';
    html += '<p class="pdp-cat">' + esc(p.categoryName) + "</p>";
    html += '<h1 class="pdp-title">' + esc(p.name) + "</h1>";
    html += '<div class="pdp-rating-row">' + starsHTML(p.rating, 12);
    if (p.reviewCount > 0) html += "<span>" + p.rating.toFixed(1) + " · " + p.reviewCount + " review" + (p.reviewCount === 1 ? "" : "s") + '</span><a href="#reviews">Read reviews</a>';
    else html += "<span>No reviews yet</span>";
    html += '<span class="dot"></span><span>SKU ' + esc(p.sku) + "</span></div>";

    html += '<div class="pdp-price-row"><span class="pdp-price">' + formatPrice(price) + "</span>";
    if (p.salePrice != null) html += '<span class="pdp-old">' + formatPrice(p.price) + '</span><span class="pdp-save">Save ' + discount + "%</span>";
    html += "</div>";
    html += '<p class="pdp-tax-note">Free delivery on orders over ' + formatPrice(FREE_SHIPPING) + "</p>";
    html += '<p class="pdp-desc">' + esc(p.shortDescription) + "</p>";
    html += '<p class="pdp-stock"><span class="stock-dot' + (lowStock ? " low" : inStock ? "" : " out") + '"></span>' +
      (inStock ? (lowStock ? "Only " + p.stock + " left in stock" : "In stock — ready to ship") : "Currently out of stock") + "</p>";

    html += '<div class="buy-row">';
    html += '<div class="qty" aria-label="Quantity selector">';
    html += '<button type="button" data-pdp-minus aria-label="Decrease quantity" disabled>' + icon("minus", 20) + "</button>";
    html += '<span data-pdp-qty aria-live="polite">1</span>';
    html += '<button type="button" data-pdp-plus aria-label="Increase quantity"' + (p.stock <= 1 ? " disabled" : "") + ">" + icon("plus", 20) + "</button>";
    html += "</div>";
    html += '<button type="button" class="btn btn-gold" data-add="' + p.id + '" data-qty="1"' + (inStock ? "" : " disabled") + ">" +
      icon("bag", 17) + (inStock ? "Add to Cart" : "Out of Stock") + "</button>";
    html += "</div>";

    html += '<div class="pdp-secondary">';
    html += '<button type="button" class="btn" data-buy-now="' + p.id + '"' + (inStock ? "" : " disabled") + ">Buy Now " + icon("arrow", 15) + "</button>";
    html += '<button type="button" class="btn' + (inWishlist(p.id) ? " btn-outline-gold" : "") + '" data-wish="' + p.id + '" data-wish-label aria-pressed="' + (inWishlist(p.id) ? "true" : "false") + '">' +
      icon("heart", 16) + " " + (inWishlist(p.id) ? "Saved" : "Wishlist") + "</button>";
    html += "</div>";

    html += '<div class="pdp-secondary" style="margin-top:8px">';
    html += '<a href="' + waLink(productEnquiry(p)) + '" target="_blank" rel="noreferrer noopener" class="btn" style="grid-column:1 / -1" data-wa data-wa-msg="' + esc(productEnquiry(p)) + '">' +
      WA_ICON + " Order This Watch on WhatsApp</a>";
    html += "</div>";

    html += '<div class="pdp-mobile-bar"><button type="button" class="btn btn-gold" data-add="' + p.id + '" data-qty="1"' + (inStock ? "" : " disabled") + ">" + icon("bag", 16) + " Add to Cart</button></div>";

    html += '<div class="pdp-assurance">';
    html += '<div class="assurance">' + icon("truck", 20) + "<span>Nationwide delivery in 2–4 working days</span></div>";
    html += '<div class="assurance">' + icon("shield-check", 20) + "<span>" + esc(p.specs.warranty || "Quality-checked before dispatch") + "</span></div>";
    html += '<div class="assurance">' + icon("refresh", 20) + "<span>7-day easy exchange policy</span></div>";
    html += "</div>";

    html += '<div class="spec-panel">' + mainKeys.map(function (key) {
      return '<div class="spec-row"><span>' + esc(specLabel(key)) + "</span><span>" + esc(p.specs[key]) + "</span></div>";
    }).join("") + "</div>";

    var paras = String(p.description || "").split("\n\n").map(function (para, i) {
      return "<p" + (i > 0 ? ' style="margin-top:12px"' : "") + ">" + esc(para) + "</p>";
    }).join("");

    html += '<div class="accordion">';
    html += '<div class="acc-item"><button type="button" class="acc-trigger" aria-expanded="true" aria-controls="acc-panel-0">Full Description' + icon("plus", 15) + '</button><div class="acc-content" id="acc-panel-0">' + paras + "</div></div>";
    html += '<div class="acc-item"><button type="button" class="acc-trigger" aria-expanded="false" aria-controls="acc-panel-1">Specifications' + icon("plus", 15) + '</button><div class="acc-content" id="acc-panel-1" hidden><div class="spec-panel" style="margin-top:0">' + specRowsHTML(p.specs) + "</div></div></div>";
    html += '<div class="acc-item"><button type="button" class="acc-trigger" aria-expanded="false" aria-controls="acc-panel-2">Delivery &amp; Returns' + icon("plus", 15) + '</button><div class="acc-content" id="acc-panel-2" hidden><ul>' +
      "<li>Orders are dispatched within 24 hours on working days.</li>" +
      "<li>Delivery across Pakistan in 2–4 working days; remote areas may take longer.</li>" +
      "<li>Cash on Delivery available nationwide.</li>" +
      '<li>7-day exchange for unused watches with original packaging — see our <a href="returns-refunds.html" style="color:var(--gold)">returns policy</a>.</li>' +
      "</ul></div></div>";
    html += '<div class="acc-item"><button type="button" class="acc-trigger" aria-expanded="false" aria-controls="acc-panel-3">Care &amp; Warranty' + icon("plus", 15) + '</button><div class="acc-content" id="acc-panel-3" hidden><ul>' +
      "<li>Keep your watch away from extreme heat, moisture and magnetic fields.</li>" +
      "<li>Clean the case and strap with a soft dry cloth.</li>" +
      "<li>" + esc(p.specs.warranty || "This watch is quality-checked and covered by our standard warranty.") + "</li>" +
      '<li>Questions? <a href="' + waLink(productEnquiry(p)) + '" target="_blank" rel="noreferrer noopener" data-wa data-wa-msg="' + esc(productEnquiry(p)) + '" style="color:var(--gold)">Message us on WhatsApp</a>.</li>' +
      "</ul></div></div>";
    html += "</div></div>";
    return html;
  }

  function productEnquiry(p) {
    var price = p.salePrice != null ? p.salePrice : p.price;
    return "Hello " + (settings.storeName || "Janan Watch") + ",\n\nI am interested in this watch:\n\nWatch: " + p.name +
      "\nSKU: " + p.sku + "\nPrice: " + formatPrice(price) + "\n\nCould you share availability and delivery details?\n\nThank you.";
  }

  function reviewsHTML(p) {
    var list = approvedReviews(p.id);
    var html = '<section class="pdp-reviews" id="reviews">';
    html += '<div class="section-head"><div><span class="eyebrow">Reviews</span><h2 class="section-title">What Our Customers Say</h2></div></div>';
    html += '<div class="review-summary"><div class="rating-big"><strong>' + (p.rating > 0 ? p.rating.toFixed(1) : "—") + "</strong>" +
      starsHTML(p.rating, 14) + "<small>" +
      (p.reviewCount > 0 ? "Based on " + p.reviewCount + " verified review" + (p.reviewCount === 1 ? "" : "s") : "Be the first to review this watch") +
      "</small></div></div>";
    if (list.length) {
      html += '<div class="review-list">' + list.map(function (r) {
        return '<article class="review-list-item"><div class="review-list-head">' + starsHTML(r.rating, 11) +
          "<strong>" + esc(r.name) + "</strong><time datetime=\"" + esc(r.date) + "\">" + formatDate(r.date) + "</time></div>" +
          (r.title ? "<h4>" + esc(r.title) + "</h4>" : "") + "<p>" + esc(r.text) + "</p></article>";
      }).join("") + "</div>";
    } else {
      html += '<p class="review-empty">No published reviews yet — your review could be the first.</p>';
    }
    return html + "</section>";
  }

  function productLd(p) {
    var price = p.salePrice != null ? p.salePrice : p.price;
    var base = location.href.split("#")[0].split("?")[0];
    var ld = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      image: [asset(p.images[0])],
      description: p.shortDescription,
      sku: p.sku,
      brand: { "@type": "Brand", name: "Janan Watch" },
      offers: {
        "@type": "Offer",
        priceCurrency: "PKR",
        price: String(price),
        availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: base
      }
    };
    if (p.reviewCount > 0) ld.aggregateRating = { "@type": "AggregateRating", ratingValue: String(p.rating), reviewCount: String(p.reviewCount) };
    return ld;
  }

  function initProductPage() {
    var root = document.querySelector("[data-pdp]");
    if (!root) return;
    var p = findProduct(param("id"));
    var crumbsEl = document.querySelector("[data-pdp-crumbs]");
    if (!p) {
      root.innerHTML = '<div class="empty-state"><h2>Watch not found</h2><p>The piece you are looking for is no longer available. Explore the full collection instead.</p><a href="watches.html" class="btn btn-gold">View All Watches</a></div>';
      return;
    }
    document.title = p.name + " — " + formatPrice(p.salePrice != null ? p.salePrice : p.price) + " | Janan Watch";
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", p.shortDescription + " Shop the " + p.name + " at Janan Watch with nationwide delivery across Pakistan.");

    if (crumbsEl) {
      crumbsEl.innerHTML = '<a href="index.html">Home</a><span>/</span><a href="watches.html">Watches</a><span>/</span>' +
        '<a href="watches.html?category=' + p.categorySlug + '">' + esc(p.categoryName) + "</a><span>/</span><span aria-current=\"page\">" + esc(p.name) + "</span>";
    }

    var gallery = '<div class="gallery"><div class="gallery-main" role="button" tabindex="0" aria-label="Zoom into product image">' +
      '<img class="fill-img" data-gallery-main src="' + asset(p.images[0]) + '" alt="' + esc(p.name) + ' — view 1">' +
      '<span class="gallery-zoom-hint">' + icon("zoom", 12) + " Hover to zoom</span></div>" +
      '<div class="gallery-thumbs" role="tablist" aria-label="Product images">' + p.images.map(function (src, i) {
        return '<button type="button" role="tab" aria-selected="' + (i === 0 ? "true" : "false") + '" aria-label="Show image ' + (i + 1) + '" class="gallery-thumb' + (i === 0 ? " is-active" : "") + '" data-thumb="' + i + '"><img src="' + asset(src) + '" alt="" loading="lazy"></button>';
      }).join("") + "</div></div>";

    root.innerHTML = gallery + productInfoHTML(p);
    initGallery(p);
    initPdpQty(p);

    var revEl = document.querySelector("[data-pdp-reviews]");
    if (revEl) revEl.innerHTML = reviewsHTML(p);

    var relEl = document.querySelector("[data-related]");
    if (relEl) {
      var related = relatedProducts(p, 4);
      relEl.innerHTML = related.map(function (r) { return cardHTML(r); }).join("");
    }

    var ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.textContent = JSON.stringify(productLd(p)).replace(/</g, "\\u003c");
    document.head.appendChild(ld);
    track("view_item", { product: p.name, price: p.salePrice != null ? p.salePrice : p.price, currency: "PKR" });
  }

  function initGallery(p) {
    var main = document.querySelector("[data-gallery-main]");
    var box = document.querySelector(".gallery-main");
    if (!main || !box) return;
    var zoomed = false;
    var current = 0;
    document.querySelectorAll("[data-thumb]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        current = Number(btn.getAttribute("data-thumb"));
        main.src = asset(p.images[current]);
        main.alt = p.name + " — view " + (current + 1);
        document.querySelectorAll("[data-thumb]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });
        zoomed = false;
        box.classList.remove("is-zoomed");
      });
    });
    function toggleZoom() {
      zoomed = !zoomed;
      box.classList.toggle("is-zoomed", zoomed);
      var hint = box.querySelector(".gallery-zoom-hint");
      if (hint) hint.innerHTML = icon(zoomed ? "close" : "zoom", 12) + " " + (zoomed ? "Click to close" : "Hover to zoom");
      box.setAttribute("aria-label", zoomed ? "Zoom out of product image" : "Zoom into product image");
    }
    box.addEventListener("click", toggleZoom);
    box.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleZoom(); }
    });
    box.addEventListener("mousemove", function (e) {
      var rect = box.getBoundingClientRect();
      var x = ((e.clientX - rect.left) / rect.width) * 100;
      var y = ((e.clientY - rect.top) / rect.height) * 100;
      main.style.transformOrigin = x + "% " + y + "%";
    });
  }

  function initPdpQty(p) {
    var qtyEl = document.querySelector("[data-pdp-qty]");
    var minus = document.querySelector("[data-pdp-minus]");
    var plus = document.querySelector("[data-pdp-plus]");
    if (!qtyEl) return;
    var qty = 1;
    function paint() {
      qtyEl.textContent = qty;
      if (minus) minus.disabled = qty <= 1;
      if (plus) plus.disabled = qty >= (p.stock || 99);
      document.querySelectorAll('[data-add][data-qty]').forEach(function (b) { b.setAttribute("data-qty", String(qty)); });
    }
    if (minus) minus.addEventListener("click", function () { qty = Math.max(1, qty - 1); paint(); });
    if (plus) plus.addEventListener("click", function () { qty = Math.min(p.stock || 99, qty + 1); paint(); });
    var buy = document.querySelector("[data-buy-now]");
    if (buy) buy.addEventListener("click", function () {
      addToCart({ productId: p.id, slug: p.slug, name: p.name, price: p.salePrice != null ? p.salePrice : p.price, image: p.images[0], sku: p.sku, stock: p.stock }, qty);
      location.href = "checkout.html";
    });
    paint();
  }

  function initAccordion() {
    document.querySelectorAll(".acc-trigger").forEach(function (btn) {
      if (btn.hasAttribute("data-bound")) return;
      btn.setAttribute("data-bound", "1");
      btn.addEventListener("click", function () {
        var expanded = btn.getAttribute("aria-expanded") === "true";
        var panel = document.getElementById(btn.getAttribute("aria-controls"));
        btn.setAttribute("aria-expanded", expanded ? "false" : "true");
        if (panel) panel.hidden = expanded;
      });
    });
  }

  /* ------------------------------------------------------------
     Cart page
     ------------------------------------------------------------ */
  function emptyState(kind) {
    if (kind === "wishlist") {
      return '<div class="empty-state cart-empty">' + icon("heart", 34) + "<h2>Your wishlist is empty</h2>" +
        "<p>Tap the heart on any watch to keep it here for later. Saved pieces stay on this device.</p>" +
        '<a href="watches.html" class="btn btn-gold">Browse the Collection ' + icon("arrow", 15) + "</a></div>";
    }
    return '<div class="empty-state cart-empty">' + icon("bag", 34) + "<h2>Your bag is empty</h2>" +
      "<p>Every collection starts with a single piece. Explore our watches and find yours.</p>" +
      '<a href="watches.html" class="btn btn-gold">Explore the Collection ' + icon("arrow", 15) + "</a></div>";
  }

  function renderCartPage() {
    var root = document.querySelector("[data-cart-root]");
    if (!root) return;
    if (!cart.length) { root.innerHTML = emptyState("cart"); return; }
    var sub = subtotal();
    var shipping = sub >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
    var total = sub + shipping;
    var remaining = Math.max(0, FREE_SHIPPING - sub);
    var progress = Math.min(100, Math.round((sub / FREE_SHIPPING) * 100));

    var html = '<div class="cart-layout"><div><div class="cart-list">';
    cart.forEach(function (item) {
      html += '<div class="cart-row"><a href="' + productLink(item.slug) + '" class="cart-img" aria-hidden="true" tabindex="-1">' +
        '<img src="' + asset(item.image) + '" alt="" loading="lazy"></a>' +
        '<div class="cart-info"><h3><a href="' + productLink(item.slug) + '">' + esc(item.name) + "</a></h3>" +
        '<p class="cart-meta">SKU ' + esc(item.sku) + "</p>" +
        '<div class="cart-controls"><div class="qty" aria-label="Quantity for ' + esc(item.name) + '">' +
        '<button type="button" data-cart-minus="' + item.productId + '" aria-label="Decrease quantity"' + (item.qty <= 1 ? " disabled" : "") + ">" + icon("minus", 20) + "</button>" +
        "<span>" + item.qty + "</span>" +
        '<button type="button" data-cart-plus="' + item.productId + '" aria-label="Increase quantity"' + (item.qty >= (item.stock || 99) ? " disabled" : "") + ">" + icon("plus", 20) + "</button></div>" +
        '<button type="button" class="cart-remove" data-cart-remove="' + item.productId + '">' + icon("trash", 20) + " Remove</button>" +
        "</div></div>" +
        '<div class="cart-line-price">' + formatPrice(item.price * item.qty) + "<small>" + formatPrice(item.price) + " each</small></div></div>";
    });
    html += "</div>" +
      '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px">' +
      '<a href="watches.html" class="cart-continue">' + icon("arrow-left", 20) + " Continue shopping</a>" +
      '<button type="button" class="cart-remove" data-clear-cart>' + icon("trash", 20) + " Clear bag</button></div></div>";

    html += '<aside class="summary" aria-label="Order summary"><h2>Order Summary</h2>' +
      '<div class="ship-progress"><p>' + (remaining > 0 ? "Add " + formatPrice(remaining) + " more for free delivery." : "You've unlocked free delivery.") + "</p>" +
      '<div class="ship-bar"><span style="width:' + progress + '%"></span></div></div>' +
      '<div class="summary-row"><span>Subtotal (' + cartCount() + " items)</span><strong>" + formatPrice(sub) + "</strong></div>" +
      '<div class="summary-row"><span>Delivery</span><strong>' + (shipping === 0 ? "Free" : formatPrice(shipping)) + "</strong></div>" +
      '<div class="summary-row total"><span>Total</span><strong>' + formatPrice(total) + "</strong></div>" +
      '<a href="checkout.html" class="btn btn-gold" style="width:100%">Proceed to Checkout ' + icon("arrow", 15) + "</a>" +
      '<p class="summary-note">Cash on Delivery available across Pakistan. Prices include all applicable taxes.</p></aside></div>';

    root.innerHTML = html;
  }

  /* ------------------------------------------------------------
     Wishlist page
     ------------------------------------------------------------ */
  function renderWishlistPage() {
    var root = document.querySelector("[data-wishlist-root]");
    if (!root) return;
    if (!wishlist.length) { root.innerHTML = emptyState("wishlist"); return; }
    var saved = ratedProducts.filter(function (p) {
      return wishlist.some(function (w) { return w.productId === p.id; });
    });
    root.innerHTML = '<div class="product-grid cols-3">' + saved.map(function (p) { return cardHTML(p); }).join("") + "</div>" +
      '<p class="summary-note" style="margin-top:26px">' + saved.length + " saved piece" + (saved.length === 1 ? "" : "s") +
      " on this device. Wishlist items are stored locally and removed from the list when you add them to your bag.</p>";
  }

  /* ------------------------------------------------------------
     Search results page
     ------------------------------------------------------------ */
  function initSearchPage() {
    var root = document.querySelector("[data-search-root]");
    if (!root) return;
    var term = String(param("q") || "").trim();
    var heading = document.querySelector("[data-search-heading]");
    var sub = document.querySelector("[data-search-sub]");
    if (heading) heading.textContent = term ? "Results for “" + term + "”" : "Search the Collection";
    if (term.length < 2) {
      if (sub) sub.textContent = "Type a watch name, style or reference to find your next piece.";
      root.innerHTML = '<div class="empty-state">' + icon("search", 20) + "<h2>Start typing to search</h2>" +
        "<p>Enter at least two characters, or browse a category below.</p>" +
        '<div class="active-filters" style="justify-content:center">' +
        categories.map(function (c) { return '<a href="watches.html?category=' + c.slug + '" class="chip">' + esc(c.name) + "</a>"; }).join("") +
        "</div></div>";
      return;
    }
    var params = new URLSearchParams({ q: term });
    var result = queryProducts(params, 24);
    if (sub) sub.textContent = result.total + " watch" + (result.total === 1 ? "" : "es") + " found. Refine your search below.";
    if (!result.items.length) {
      root.innerHTML = '<div class="empty-state">' + icon("search", 20) + "<h2>No watches found for “" + esc(term) + "”</h2>" +
        "<p>Try a different spelling, a broader term, or browse the full collection.</p>" +
        '<a href="watches.html" class="btn btn-gold">View All Watches</a></div>';
      return;
    }
    root.innerHTML = '<div class="product-grid cols-3">' + result.items.map(cardHTML).join("") + "</div>" +
      '<div style="text-align:center;margin-top:36px"><a href="watches.html?q=' + encodeURIComponent(term) + '" class="btn">Open in Full Catalogue ' + icon("arrow", 15) + "</a></div>";
  }

  /* ------------------------------------------------------------
     Checkout
     ------------------------------------------------------------ */
  var checkoutCoupon = null;

  function couponDiscount(code, sub) {
    var coupon = coupons.filter(function (c) { return String(c.code).toUpperCase() === String(code).toUpperCase(); })[0];
    if (!coupon) return { ok: false, error: "This coupon code is not valid." };
    if (!coupon.active) return { ok: false, error: "This coupon is not active." };
    if (coupon.expiresAt && new Date(coupon.expiresAt + "T23:59:59") < new Date()) return { ok: false, error: "This coupon has expired." };
    if (coupon.minSubtotal && sub < coupon.minSubtotal) {
      return { ok: false, error: "Add " + formatPrice(coupon.minSubtotal - sub) + " more to use this coupon." };
    }
    var discount = coupon.type === "percent" ? Math.round((sub * coupon.value) / 100) : Number(coupon.value);
    discount = Math.min(discount, sub);
    return { ok: true, code: coupon.code, discount: discount, message: coupon.code + " applied — you saved " + formatPrice(discount) + "." };
  }

  function checkoutTotals() {
    var sub = subtotal();
    var shipping = sub >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
    var discount = checkoutCoupon ? checkoutCoupon.discount : 0;
    return { sub: sub, shipping: shipping, discount: discount, total: Math.max(0, sub - discount + shipping) };
  }

  function renderCheckoutSummary() {
    var summary = document.querySelector("[data-checkout-summary]");
    if (!summary) return;
    var t = checkoutTotals();
    var html = '<h2>Your Order</h2><div class="mini-cart">';
    cart.forEach(function (item) {
      html += '<div class="mini-cart-item"><div class="thumb"><img src="' + asset(item.image) + '" alt="" loading="lazy"></div>' +
        "<div><h4>" + esc(item.name) + "</h4><p>Qty " + item.qty + " · " + esc(item.sku) + "</p></div>" +
        '<span class="line-total">' + formatPrice(item.price * item.qty) + "</span></div>";
    });
    html += "</div>";
    html += '<div class="coupon-row"><input type="text" data-coupon-input placeholder="Coupon code" aria-label="Coupon code" value="' + (checkoutCoupon ? checkoutCoupon.code : "") + '">' +
      '<button type="button" class="btn btn-sm" data-apply-coupon>Apply</button></div>';
    if (checkoutCoupon) html += '<p class="coupon-msg ok" role="status">' + esc(checkoutCoupon.message) + "</p>";
    html += '<div class="summary-row" style="margin-top:10px"><span>Subtotal</span><strong>' + formatPrice(t.sub) + "</strong></div>";
    if (t.discount > 0) html += '<div class="summary-row"><span>Discount (' + esc(checkoutCoupon.code) + ')</span><strong style="color:var(--success)">− ' + formatPrice(t.discount) + "</strong></div>";
    html += '<div class="summary-row"><span>Delivery</span><strong>' + (t.shipping === 0 ? "Free" : formatPrice(t.shipping)) + "</strong></div>";
    html += '<div class="summary-row total"><span>Total</span><strong>' + formatPrice(t.total) + "</strong></div>";
    html += '<p class="summary-note">' + (document.querySelector('input[name="payment"]:checked') &&
      document.querySelector('input[name="payment"]:checked').value === "whatsapp"
      ? "After placing your order you can send the summary to us on WhatsApp for instant confirmation."
      : "Pay cash to the courier when your order is delivered. Please keep your phone reachable.") + "</p>";
    summary.innerHTML = html;

    var submit = document.querySelector("[data-checkout-submit]");
    if (submit) submit.innerHTML = "Place Order · " + formatPrice(t.total) + " " + icon("arrow", 16);
    bindCoupon();
  }

  function bindCoupon() {
    var btn = document.querySelector("[data-apply-coupon]");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var input = document.querySelector("[data-coupon-input]");
      var code = input ? input.value.trim() : "";
      if (!code) return;
      var result = couponDiscount(code, subtotal());
      if (!result.ok) {
        checkoutCoupon = null;
        renderCheckoutSummary();
        var msg = document.createElement("p");
        msg.className = "coupon-msg err";
        msg.setAttribute("role", "status");
        msg.textContent = result.error;
        var row = document.querySelector(".coupon-row");
        if (row && row.parentNode) row.parentNode.insertBefore(msg, row.nextSibling);
        return;
      }
      checkoutCoupon = result;
      renderCheckoutSummary();
      track("coupon_applied", { code: result.code, discount: result.discount });
    });
  }

  function nextOrderNumber() {
    var seq = Number(localStorage.getItem(ORDER_SEQ_KEY) || 10243) + 1;
    try { localStorage.setItem(ORDER_SEQ_KEY, String(seq)); } catch (e) { /* ignore */ }
    return "JW-" + seq;
  }

  function initCheckout() {
    var body = document.querySelector("[data-checkout-body]");
    if (!body) return;
    if (!cart.length) {
      body.innerHTML = '<div class="empty-state cart-empty">' + icon("bag", 34) + "<h2>Nothing to check out</h2>" +
        "<p>Your bag is empty. Add a watch to your bag before proceeding to checkout.</p>" +
        '<a href="watches.html" class="btn btn-gold">Explore the Collection ' + icon("arrow", 15) + "</a></div>";
      return;
    }
    renderCheckoutSummary();
    track("begin_checkout", { items: cart.length, value: subtotal() });

    document.querySelectorAll('input[name="payment"]').forEach(function (radio) {
      radio.addEventListener("change", function () {
        document.querySelectorAll(".pay-option").forEach(function (label) {
          var input = label.querySelector("input");
          label.classList.toggle("is-active", input && input.checked);
        });
        renderCheckoutSummary();
      });
    });

    var form = document.querySelector("#checkout-form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!cart.length) return;
        var data = new FormData(form);
        var customer = {
          name: String(data.get("name") || "").trim(),
          phone: String(data.get("phone") || "").trim(),
          email: String(data.get("email") || "").trim(),
          city: String(data.get("city") || "").trim(),
          address: String(data.get("address") || "").trim(),
          postalCode: String(data.get("postalCode") || "").trim(),
          notes: String(data.get("notes") || "").trim()
        };
        var totals = checkoutTotals();
        var number = nextOrderNumber();
        var payment = String(data.get("payment") || "cod");
        var message = orderMessage(number, customer, totals);
        var waHref = waLink(message);
        var firstName = customer.name.split(" ")[0];

        track("purchase", { order: number, value: totals.total, currency: "PKR", items: cart.length });
        document.querySelector("[data-checkout-body]").innerHTML =
          '<div class="checkout-success">' + icon("check-circle", 20) +
          "<h2>Thank you" + (firstName ? ", " + esc(firstName) : "") + "!</h2>" +
          "<p>Your order has been received. Our team will contact you shortly on WhatsApp or by phone to confirm your delivery details.</p>" +
          '<div class="order-ref">' + icon("package", 15) + " Order " + number + " · " + formatPrice(totals.total) + "</div>" +
          '<div class="success-actions">' +
          '<a href="' + waHref + '" target="_blank" rel="noreferrer noopener" class="btn btn-gold" data-confirm-wa>' + WA_ICON + " Confirm on WhatsApp</a>" +
          '<a href="watches.html" class="btn">Continue Shopping</a></div>' +
          '<p class="summary-note" style="margin-top:22px">A confirmation summary has been prepared for you. Keep your order number handy for any questions.</p></div>';
        clearCart();
        window.scrollTo({ top: 0, behavior: "smooth" });
        var confirm = document.querySelector("[data-confirm-wa]");
        if (confirm) confirm.addEventListener("click", function () { track("whatsapp_order_sent", { order: number }); });
      });
    }
  }

  function orderMessage(number, customer, totals) {
    var lines = cart.map(function (item) {
      return "• " + item.name + " (x" + item.qty + ") — " + formatPrice(item.price * item.qty);
    });
    var msg = "Hello " + (settings.storeName || "Janan Watch") + ", I would like to place an order:\n\n" + lines.join("\n") +
      "\n\nSubtotal: " + formatPrice(totals.sub) +
      "\nDelivery: " + (totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)) +
      (totals.discount ? "\nDiscount: -" + formatPrice(totals.discount) : "") +
      "\nTotal: " + formatPrice(totals.total) +
      "\n\nCustomer Name: " + customer.name +
      "\nPhone: " + customer.phone +
      "\nCity: " + customer.city +
      "\nAddress: " + customer.address + (customer.postalCode ? ", " + customer.postalCode : "") +
      (customer.notes ? "\nNotes: " + customer.notes : "") +
      "\n\nOrder: " + number + "\n\nThank you.";
    return msg;
  }

  /* ------------------------------------------------------------
     Contact + newsletter forms
     ------------------------------------------------------------ */
  function initContactForm() {
    var form = document.querySelector("#contact-form");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var message = "Hello " + (settings.storeName || "Janan Watch") + ",\n\nName: " + String(data.get("name") || "") +
        "\nEmail: " + String(data.get("email") || "") +
        "\nPhone: " + String(data.get("phone") || "") +
        "\nSubject: " + String(data.get("subject") || "General enquiry") +
        "\n\n" + String(data.get("message") || "");
      window.open(waLink(message), "_blank", "noopener");
      var success = document.querySelector("[data-contact-success]");
      if (success) success.hidden = false;
      form.reset();
      track("contact_submitted", {});
    });
  }

  function initNewsletter() {
    document.querySelectorAll(".newsletter-form").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var input = form.querySelector('input[type="email"]');
        var email = input ? input.value.trim() : "";
        if (!email) return;
        var subs = readLS(SUBS_KEY);
        if (!subs.some(function (s) { return s.email === email; })) subs.push({ email: email, date: new Date().toISOString() });
        writeLS(SUBS_KEY, subs);
        if (input) input.value = "";
        var note = form.parentNode.querySelector(".newsletter-note");
        if (!note) {
          note = document.createElement("p");
          note.className = "newsletter-note";
          form.parentNode.appendChild(note);
        }
        note.style.color = "var(--success)";
        note.textContent = "You're on the Janan list. New arrivals, first look.";
        note.setAttribute("role", "status");
        track("newsletter_subscribed", {});
      });
    });
  }

  /* ------------------------------------------------------------
     Article share links
     ------------------------------------------------------------ */
  function initShare() {
    var base = location.href.split("#")[0].split("?")[0];
    var title = document.title;
    document.querySelectorAll("[data-share]").forEach(function (a) {
      var kind = a.getAttribute("data-share");
      if (kind === "whatsapp") a.href = "https://wa.me/?text=" + encodeURIComponent(title + " " + base);
      if (kind === "facebook") a.href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(base);
      if (kind === "x") a.href = "https://twitter.com/intent/tweet?url=" + encodeURIComponent(base) + "&text=" + encodeURIComponent(title);
    });
  }

  /* ------------------------------------------------------------
     JSON-LD for home and articles
     ------------------------------------------------------------ */
  function injectJsonLd() {
    var page = document.body.getAttribute("data-page");
    var base = location.href.split("#")[0].split("?")[0].replace(/[^\/]*$/, "");
    var scripts = [];
    if (page === "home") {
      scripts.push({
        "@context": "https://schema.org", "@type": "Organization",
        name: "Janan Watch", url: base, logo: base + "images/brand/mark.webp",
        contactPoint: [{ "@type": "ContactPoint", telephone: "+" + WA_DIGITS, contactType: "customer service", areaServed: "PK", availableLanguage: ["English", "Urdu"] }],
        sameAs: Object.keys(settings.socials || {}).map(function (k) { return settings.socials[k]; })
      });
      scripts.push({
        "@context": "https://schema.org", "@type": "WebSite", name: "Janan Watch", url: base,
        potentialAction: { "@type": "SearchAction", target: base + "search.html?q={search_term_string}", "query-input": "required name=search_term_string" }
      });
    }
    var ldEl = document.querySelector("[data-ld]");
    if (ldEl) {
      try { scripts.push(JSON.parse(ldEl.textContent)); } catch (e) { /* ignore */ }
    }
    scripts.forEach(function (data) {
      var s = document.createElement("script");
      s.type = "application/ld+json";
      s.textContent = JSON.stringify(data).replace(/</g, "\\u003c");
      document.head.appendChild(s);
    });
    if (!document.querySelector('link[rel="canonical"]')) {
      var link = document.createElement("link");
      link.rel = "canonical";
      link.href = base;
      document.head.appendChild(link);
    }
  }

  /* ------------------------------------------------------------
     Global delegated click handling
     ------------------------------------------------------------ */
  function initDelegates() {
    document.addEventListener("click", function (e) {
      var addBtn = e.target.closest("[data-add]");
      if (addBtn) {
        if (addBtn.disabled) return;
        var id = addBtn.getAttribute("data-add");
        var p = ratedProducts.filter(function (x) { return x.id === id; })[0];
        if (p) addToCart({
          productId: p.id, slug: p.slug, name: p.name,
          price: p.salePrice != null ? p.salePrice : p.price,
          image: p.images[0], sku: p.sku, stock: p.stock
        }, Number(addBtn.getAttribute("data-qty") || 1));
        return;
      }
      var wishBtn = e.target.closest("[data-wish]");
      if (wishBtn) {
        var pid = wishBtn.getAttribute("data-wish");
        var product = ratedProducts.filter(function (x) { return x.id === pid; })[0];
        if (product) toggleWishlist({
          productId: product.id, slug: product.slug, name: product.name,
          price: product.salePrice != null ? product.salePrice : product.price,
          image: product.images[0]
        });
        return;
      }
      var minus = e.target.closest("[data-cart-minus]");
      if (minus) {
        var mid = minus.getAttribute("data-cart-minus");
        var item = cart.filter(function (i) { return i.productId === mid; })[0];
        if (item) { setCartQty(mid, item.qty - 1); renderCartPage(); }
        return;
      }
      var plus = e.target.closest("[data-cart-plus]");
      if (plus) {
        var plusId = plus.getAttribute("data-cart-plus");
        var item2 = cart.filter(function (i) { return i.productId === plusId; })[0];
        if (item2) { setCartQty(plusId, item2.qty + 1); renderCartPage(); }
        return;
      }
      var remove = e.target.closest("[data-cart-remove]");
      if (remove) { removeFromCart(remove.getAttribute("data-cart-remove")); renderCartPage(); return; }
      if (e.target.closest("[data-clear-cart]")) { clearCart(); renderCartPage(); return; }
    });

    window.addEventListener("storage", function (e) {
      if (e.key === CART_KEY) { cart = readLS(CART_KEY); syncBadges(); if (document.querySelector("[data-cart-root]")) renderCartPage(); }
      if (e.key === WISH_KEY) { wishlist = readLS(WISH_KEY); syncBadges(); if (document.querySelector("[data-wishlist-root]")) renderWishlistPage(); }
    });
  }

  /* ------------------------------------------------------------
     Boot
     ------------------------------------------------------------ */
  function init() {
    initHeader();
    initSettingsLinks();
    initReveal();
    initHero();
    initHome();
    initCatalog();
    initProductPage();
    initAccordion();
    renderCartPage();
    renderWishlistPage();
    initSearchPage();
    initCheckout();
    initContactForm();
    initNewsletter();
    initShare();
    injectJsonLd();
    initDelegates();
    syncBadges();
    document.documentElement.classList.add("js-ready");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
