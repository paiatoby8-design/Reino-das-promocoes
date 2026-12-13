
"use strict";

/*
 * REINO DAS PROMOCOES
 * Nucleo inicial do sistema de ofertas.
 * Versao 1.0.0
 */

const CONFIG = {
  name: "Reino das Promoções",
  slogan: "As melhores ofertas em um só lugar!",
  currency: "BRL",
  locale: "pt-BR",

  trustedDomains: [
    "mercadolivre.com.br",
    "amazon.com.br",
    "shopee.com.br",
    "magazineluiza.com.br",
    "kabum.com.br",
    "casasbahia.com.br",
    "americanas.com.br"
  ],

  minimumDiscount: 0,
  requireVerifiedSource: true
};

// Formata valores em reais.
function money(value) {
  return Number(value).toLocaleString(CONFIG.locale, {
    style: "currency",
    currency: CONFIG.currency
  });
}

// Verifica se o endereço pertence a uma loja autorizada.
function isTrustedUrl(value) {
  try {
    const url = new URL(value);

    if (url.protocol !== "https:") return false;

    return CONFIG.trustedDomains.some(domain =>
      url.hostname === domain ||
      url.hostname.endsWith("." + domain)
    );
  } catch {
    return false;
  }
}

// Calcula o desconto real.
function calculateDiscount(originalPrice, currentPrice) {
  const original = Number(originalPrice);
  const current = Number(currentPrice);

  if (
    !Number.isFinite(original) ||
    !Number.isFinite(current) ||
    original <= 0 ||
    current < 0 ||
    current >= original
  ) {
    return 0;
  }

  return Math.round(
    ((original - current) / original) * 100
  );
}

// Valida os dados recebidos.
function validateOffer(offer) {
  const errors = [];

  if (!offer || typeof offer !== "object") {
    return { valid: false, errors: ["Oferta inválida."] };
  }

  if (!offer.title || !offer.title.trim()) {
    errors.push("Produto sem nome.");
  }

  if (!offer.store || !offer.store.trim()) {
    errors.push("Loja não informada.");
  }

  if (!Number.isFinite(Number(offer.price)) ||
      Number(offer.price) <= 0) {
    errors.push("Preço inválido.");
  }

  if (!isTrustedUrl(offer.productUrl)) {
    errors.push("Link de loja não confiável.");
  }

  if (CONFIG.requireVerifiedSource && offer.sourceVerified !== true) {
    errors.push("Fonte ainda não verificada.");
  }

  if (offer.originalPrice != null &&
      Number(offer.originalPrice) <= Number(offer.price)) {
    errors.push("Preço original não comprova desconto.");
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

// Prepara uma publicação.
function createPublication(offer) {
  const validation = validateOffer(offer);

  if (!validation.valid) {
    return {
      approved: false,
      errors: validation.errors
    };
  }

  const discount = calculateDiscount(
    offer.originalPrice,
    offer.price
  );

  const lines = [
    "👑 REINO DAS PROMOÇÕES",
    "",
    `🔥 ${offer.title}`,
    `🏪 Loja: ${offer.store}`,
    `💰 Preço: ${money(offer.price)}`
  ];

  if (discount > 0) {
    lines.push(
      `❌ Antes: ${money(offer.originalPrice)}`,
      `📉 Desconto: ${discount}%`
    );
  }

  // Só divulga cupons cuja validade foi confirmada.
  if (offer.coupon && offer.couponVerified === true) {
    lines.push(
      "",
      `🎟️ CUPOM: ${offer.coupon}`
    );
  }

  lines.push(
    "",
    `🛒 Comprar: ${offer.affiliateUrl || offer.productUrl}`,
    "",
    CONFIG.slogan
  );

  return {
    approved: true,
    discount,
    message: lines.join("\n")
  };
}

// Filtra ofertas sem inventar informações.
function filterOffers(offers) {
  if (!Array.isArray(offers)) return [];

  return offers
    .map(offer => ({
      offer,
      validation: validateOffer(offer)
    }))
    .filter(item => item.validation.valid)
    .map(item => item.offer);
}

module.exports = {
  CONFIG,
  money,
  isTrustedUrl,
  calculateDiscount,
  validateOffer,
  createPublication,
  filterOffers
};
