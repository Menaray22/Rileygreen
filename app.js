(() => {
  let siteConfig = null;
  let btcSpotUsd = null;
  let currentBtcEstimate = "";
  let currentRefId = "";

  function generateReferenceId() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `RLM-${num}`;
  }

  function attachImageFallback(imgEl, labelText) {
    imgEl.addEventListener(
      "error",
      () => {
        const safeLabel = encodeURIComponent(labelText || "Photo Placeholder");
        imgEl.src =
          `data:image/svg+xml;charset=UTF-8,` +
          `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560">` +
          `<rect width="100%" height="100%" fill="%23132318"/>` +
          `<rect x="24" y="24" width="852" height="512" fill="none" stroke="%23b89446" stroke-width="2" stroke-dasharray="8 8"/>` +
          `<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%23ebe3d3" font-family="Georgia, serif" font-size="24">${safeLabel}</text>` +
          `</svg>`;
      },
      { once: true }
    );
  }

  function applyTheme(theme = {}) {
    const root = document.documentElement;
    const map = {
      forestDeep: "--forest-deep",
      forestDark: "--forest-dark",
      creamBg: "--cream-bg",
      creamAlt: "--cream-alt",
      creamText: "--cream-text",
      charcoal: "--charcoal",
      charcoalMuted: "--charcoal-muted",
      charcoalBlack: "--charcoal-black",
      antiqueGold: "--antique-gold",
      antiqueGoldHover: "--antique-gold-hover",
      borderCream: "--border-cream",
      borderForest: "--border-forest"
    };
    Object.entries(map).forEach(([key, cssVar]) => {
      if (theme[key]) root.style.setProperty(cssVar, theme[key]);
    });
  }

  function sanitizeWhatsAppNumber(num) {
    return String(num || "").replace(/[^\d]/g, "");
  }

  function buildWhatsAppUrl(messageText) {
    const phone = sanitizeWhatsAppNumber(siteConfig?.management?.whatsappNumber);
    return `https://wa.me/${phone}?text=${encodeURIComponent(messageText)}`;
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text ?? "";
  }

  function highlightActiveNav() {
    const page = document.body.dataset.page || "home";
    document.querySelectorAll("#site-nav a[data-nav]").forEach((link) => {
      link.classList.toggle("active", link.dataset.nav === page);
    });
  }

  function initScrollHeader() {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function initScrollReveal() {
    const targets = document.querySelectorAll(
      ".story-copy, .notice-card, .section-heading, .music-showcase, .tour-row, .gallery-item, .tier-card, .faq-item, .cream-panel, .payment-panel, .card-form, .mgmt-card"
    );
    if (!targets.length) return;

    targets.forEach((el) => el.classList.add("reveal"));

    document.querySelectorAll(".gallery-grid, .tiers-grid, .mgmt-grid, .tour-list, .faq-list").forEach((grid) => {
      Array.from(grid.children).forEach((child, idx) => {
        child.dataset.stagger = String(Math.min(idx, 5) * 90);
      });
    });

    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const delay = Number(el.dataset.stagger || 0);
          if (delay) el.style.transitionDelay = `${delay}ms`;
          el.classList.add("is-visible");
          setTimeout(() => {
            el.style.transitionDelay = "0ms";
          }, 700 + delay);
          obs.unobserve(el);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
  }

  function openLightbox(src, caption) {
    const backdrop = document.createElement("div");
    backdrop.className = "lightbox-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");

    const card = document.createElement("div");
    card.className = "lightbox-card";

    const img = document.createElement("img");
    img.src = src;
    img.alt = caption || "Gallery Photo";

    const footer = document.createElement("div");
    footer.className = "lightbox-footer";

    const title = document.createElement("span");
    title.textContent = caption || "";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "lightbox-close";
    closeBtn.textContent = "Close ×";

    const close = () => {
      document.removeEventListener("keydown", onKeyDown);
      backdrop.remove();
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") close();
    };

    closeBtn.addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });
    document.addEventListener("keydown", onKeyDown);

    footer.appendChild(title);
    footer.appendChild(closeBtn);
    card.appendChild(img);
    card.appendChild(footer);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  function renderSharedChrome(config) {
    const { celebrity, management } = config;
    const pageTitles = {
      home: `${celebrity.name} | Official Portal — ${management.companyName}`,
      bookings: `Bookings | ${celebrity.name} — ${management.companyName}`,
      memberships: `Memberships | ${celebrity.name} — ${management.companyName}`,
      checkout: `Checkout | ${celebrity.name} — ${management.companyName}`,
      management: `Management Desk | ${celebrity.name} — ${management.companyName}`,
      "404": `Page Not Found | ${celebrity.name}`
    };
    const page = document.body.dataset.page || "home";
    document.title = pageTitles[page] || celebrity.name;

    setText("nav-brand", celebrity.name);
    setText("footer-brand", celebrity.name);
    setText(
      "footer-mgmt-line",
      `© ${new Date().getFullYear()} Official Representation by ${management.companyName}`
    );
    setText("footer-disclaimer", management.contractDisclaimer);
  }

  function renderFaqSection(config) {
    const faqList = document.getElementById("faq-list");
    if (!faqList || !Array.isArray(config.faqs)) return;

    faqList.innerHTML = "";
    config.faqs.forEach((item) => {
      const box = document.createElement("div");
      box.className = "faq-item";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "faq-trigger";
      btn.setAttribute("aria-expanded", "false");
      btn.innerHTML = `<span></span><span class="faq-icon" aria-hidden="true">+</span>`;
      btn.querySelector("span").textContent = item.question;

      const panel = document.createElement("div");
      panel.className = "faq-panel";
      const p = document.createElement("p");
      p.textContent = item.answer;
      panel.appendChild(p);

      btn.addEventListener("click", () => {
        const isOpen = box.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(isOpen));
      });

      box.appendChild(btn);
      box.appendChild(panel);
      faqList.appendChild(box);
    });
  }

  function renderHomePage(config) {
    const { celebrity, management, music, tourDates } = config;

    const heroImg = document.getElementById("hero-image");
    if (heroImg) {
      heroImg.src = celebrity.heroImage;
      heroImg.alt = `${celebrity.name} Space`;
      attachImageFallback(heroImg, `${celebrity.name} Space`);
    }

    setText("hero-management-badge", `Represented by ${management.companyName}`);
    setText("celeb-name", celebrity.name);
    setText("celeb-tagline", celebrity.tagline);
    setText("celeb-short-bio", celebrity.shortBio);
    setText("celeb-full-bio", celebrity.fullBio);
    setText("hero-contract-notice", management.contractDisclaimer);

    // Music & Video Section
    if (music) {
      setText("music-title", music.sectionTitle || "Listen & Acoustic Sessions");
      setText("music-note", music.featuredTrackNote || "");
      const spotifyLink = document.getElementById("spotify-link");
      const youtubeLink = document.getElementById("youtube-link");
      if (spotifyLink && music.spotifyUrl) spotifyLink.href = music.spotifyUrl;
      if (youtubeLink && music.youtubeUrl) youtubeLink.href = music.youtubeUrl;

      const embedsEl = document.getElementById("music-embeds");
      if (embedsEl) {
        embedsEl.innerHTML = "";
        if (music.spotifyEmbedUrl) {
          const wrap = document.createElement("div");
          wrap.className = "embed-frame-wrap";
          const iframe = document.createElement("iframe");
          iframe.src = music.spotifyEmbedUrl;
          iframe.height = "152";
          iframe.loading = "lazy";
          iframe.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
          wrap.appendChild(iframe);
          embedsEl.appendChild(wrap);
        }
        if (music.youtubeEmbedUrl) {
          const wrap = document.createElement("div");
          wrap.className = "embed-frame-wrap";
          const iframe = document.createElement("iframe");
          iframe.src = music.youtubeEmbedUrl;
          iframe.height = "260";
          iframe.loading = "lazy";
          iframe.allowFullscreen = true;
          wrap.appendChild(iframe);
          embedsEl.appendChild(wrap);
        }
      }
    }

    // Tour Dates
    const tourList = document.getElementById("tour-list");
    if (tourList) {
      tourList.innerHTML = "";
      (tourDates || []).forEach((stop) => {
        const row = document.createElement("div");
        row.className = "tour-row";

        const dateEl = document.createElement("div");
        dateEl.className = "tour-date";
        dateEl.textContent = stop.date;

        const placeEl = document.createElement("div");
        placeEl.className = "tour-place";
        const city = document.createElement("strong");
        city.textContent = stop.city;
        const venue = document.createElement("span");
        venue.textContent = stop.venue;
        placeEl.appendChild(city);
        placeEl.appendChild(venue);

        const statusEl = document.createElement("span");
        statusEl.className = "tour-status";
        statusEl.textContent = stop.status;

        const action = document.createElement("a");
        action.href = stop.actionUrl || "memberships.html";
        action.className = "btn btn-gold btn-sm";
        action.textContent = stop.actionLabel || "VIP Pass Info";

        row.appendChild(dateEl);
        row.appendChild(placeEl);
        row.appendChild(statusEl);
        row.appendChild(action);
        tourList.appendChild(row);
      });
    }

    // Gallery
    const galleryGrid = document.getElementById("gallery-grid");
    if (galleryGrid) {
      galleryGrid.innerHTML = "";
      (celebrity.gallery || []).forEach((item, idx) => {
        const fig = document.createElement("figure");
        fig.className = "gallery-item";
        fig.tabIndex = 0;

        const mediaWrap = document.createElement("div");
        mediaWrap.className = "gallery-media";

        const img = document.createElement("img");
        img.src = item.src;
        img.alt = item.caption || `${celebrity.name} Moment ${idx + 1}`;
        img.loading = "lazy";
        attachImageFallback(img, item.caption || `Gallery ${idx + 1}`);

        mediaWrap.appendChild(img);
        fig.appendChild(mediaWrap);

        if (item.caption) {
          const cap = document.createElement("figcaption");
          cap.className = "gallery-caption";
          cap.textContent = item.caption;
          fig.appendChild(cap);
        }

        const triggerLightbox = () => openLightbox(img.src, item.caption);
        fig.addEventListener("click", triggerLightbox);
        fig.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerLightbox();
          }
        });

        galleryGrid.appendChild(fig);
      });
    }
  }

  function renderBookingsPage(config) {
    const { celebrity, management } = config;
    setText("booking-instructions", management.bookingInstructions);
    setText("booking-mgmt-name", management.companyName);

    const emailLink = document.getElementById("booking-email-link");
    if (emailLink) {
      emailLink.href = `mailto:${management.email}?subject=${encodeURIComponent(
        `Booking Inquiry - ${celebrity.name}`
      )}`;
    }

    const waLink = document.getElementById("booking-whatsapp-link");
    if (waLink) {
      waLink.href = buildWhatsAppUrl(
        `Hello ${management.companyName}, I would like to inquire about booking ${celebrity.name} for an appearance or event.`
      );
    }

    const form = document.getElementById("booking-form");
    const receipt = document.getElementById("booking-receipt");
    const resetBtn = document.getElementById("booking-receipt-reset");
    if (resetBtn && form && receipt) {
      resetBtn.addEventListener("click", () => {
        receipt.hidden = true;
        form.hidden = false;
        form.reset();
      });
    }

    attachFormHandler("booking-form", "booking-form-status", false, (payload) => {
      if (!form || !receipt) return;
      form.hidden = true;
      receipt.hidden = false;
      setText(
        "booking-receipt-summary",
        `Received inquiry from ${payload.clientName || "Organizer"} for ${payload.eventType || "an appearance"} in ${payload.eventLocation || "your location"} (${payload.eventDate || "TBD"}). Our booking team will reply via ${management.email}.`
      );
      const receiptWa = document.getElementById("booking-receipt-wa");
      if (receiptWa) {
        receiptWa.href = buildWhatsAppUrl(
          `Hello ${management.companyName}, I just submitted an event booking inquiry for ${celebrity.name}.\nOrganizer: ${payload.clientName || ""}\nEvent: ${payload.eventType || ""}\nDate: ${payload.eventDate || ""}\nLocation: ${payload.eventLocation || ""}`
        );
      }
    });
  }

  function renderMembershipsPage(config) {
    const tiersGrid = document.getElementById("tiers-grid");
    if (tiersGrid) {
      tiersGrid.innerHTML = "";
      config.membershipTiers.forEach((tier, idx) => {
        const card = document.createElement("article");
        card.className = `tier-card${idx === config.membershipTiers.length - 1 ? " featured" : ""}`;

        const visual = document.createElement("div");
        visual.className = "tier-card-visual";
        const img = document.createElement("img");
        img.src = tier.cardImage;
        img.alt = `${tier.name} Membership Card`;
        attachImageFallback(img, `${tier.name} Card`);
        visual.appendChild(img);

        const badge = document.createElement("span");
        badge.className = "tier-badge";
        badge.textContent = tier.badge || "Official Membership";

        const header = document.createElement("div");
        header.className = "tier-header";
        const title = document.createElement("h3");
        title.textContent = tier.name;
        const price = document.createElement("span");
        price.className = "tier-price";
        price.textContent = tier.priceFormatted;
        header.appendChild(title);
        header.appendChild(price);

        card.appendChild(visual);
        card.appendChild(badge);
        card.appendChild(header);

        if (tier.includesPrevious) {
          const prev = document.createElement("p");
          prev.className = "tier-includes";
          prev.textContent = tier.includesPrevious;
          card.appendChild(prev);
        }

        const list = document.createElement("ul");
        list.className = "tier-perks";
        (tier.perks || []).forEach((perk) => {
          const li = document.createElement("li");
          li.textContent = perk;
          list.appendChild(li);
        });
        card.appendChild(list);

        const actionLink = document.createElement("a");
        actionLink.href = `checkout.html?tier=${encodeURIComponent(tier.id)}`;
        actionLink.className = "btn btn-gold btn-full";
        actionLink.textContent = `Select ${tier.name} (${tier.priceFormatted})`;
        card.appendChild(actionLink);

        tiersGrid.appendChild(card);
      });
    }

    renderFaqSection(config);
  }

  async function fetchLiveBtcRate() {
    try {
      const res = await fetch("https://api.coinbase.com/v2/prices/BTC-USD/spot");
      if (!res.ok) return;
      const json = await res.json();
      const amount = parseFloat(json?.data?.amount);
      if (amount > 0) {
        btcSpotUsd = amount;
        syncSelectedOptionUI();
      }
    } catch {
      // Offline or blocked; gracefully skip live rate
    }
  }

  function assignNewReferenceId() {
    currentRefId = generateReferenceId();
    setText("summary-ref-id", currentRefId);
    const refInput = document.getElementById("apply-reference-id");
    if (refInput) refInput.value = currentRefId;
  }

  function renderCheckoutPage(config) {
    const { payments, management, membershipTiers, bookingOption } = config;

    assignNewReferenceId();
    setText("btc-network-note", payments.networkNote);

    const qrImg = document.getElementById("btc-qr-img");
    if (qrImg) {
      qrImg.src = payments.btcQrImage;
      attachImageFallback(qrImg, "BTC QR Code");
    }

    const btcInput = document.getElementById("btc-address-display");
    if (btcInput) btcInput.value = payments.btcAddress;

    setText("checkout-contract-notice", management.contractDisclaimer);
    setText("shipping-fee-note", management.shippingNotice);

    const selectEl = document.getElementById("apply-selection");
    if (selectEl) {
      membershipTiers.forEach((tier) => {
        const opt = document.createElement("option");
        opt.value = tier.id;
        opt.textContent = `${tier.name} Membership — ${tier.priceFormatted}`;
        selectEl.appendChild(opt);
      });
      if (bookingOption) {
        const bookOpt = document.createElement("option");
        bookOpt.value = bookingOption.id;
        bookOpt.textContent = bookingOption.label;
        selectEl.appendChild(bookOpt);
      }

      const params = new URLSearchParams(window.location.search);
      const preselected = params.get("tier") || params.get("option");
      if (preselected) selectEl.value = preselected;

      selectEl.addEventListener("change", syncSelectedOptionUI);
    }

    const copyBtn = document.getElementById("copy-btc-btn");
    if (copyBtn && btcInput) {
      copyBtn.addEventListener("click", async () => {
        const feedback = document.getElementById("copy-feedback");
        const orig = copyBtn.textContent;
        try {
          await navigator.clipboard.writeText(btcInput.value);
        } catch {
          btcInput.select();
          document.execCommand("copy");
        }
        if (feedback) feedback.textContent = "BTC wallet address copied.";
        copyBtn.textContent = "Copied ✓";
        setTimeout(() => {
          copyBtn.textContent = orig;
          if (feedback) feedback.textContent = "";
        }, 2500);
      });
    }

    const copyAmtBtn = document.getElementById("copy-btc-amount-btn");
    if (copyAmtBtn) {
      copyAmtBtn.addEventListener("click", async () => {
        if (!currentBtcEstimate) return;
        const orig = copyAmtBtn.textContent;
        try {
          await navigator.clipboard.writeText(currentBtcEstimate);
        } catch {
          /* ignore */
        }
        copyAmtBtn.textContent = "Copied ✓";
        setTimeout(() => {
          copyAmtBtn.textContent = orig;
        }, 2000);
      });
    }

    ["apply-name", "apply-email", "apply-whatsapp", "ship-country", "payment-txid"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", updateCheckoutWhatsAppLink);
    });

    const appForm = document.getElementById("application-form");
    const receiptCard = document.getElementById("checkout-receipt");
    const receiptReset = document.getElementById("receipt-reset-btn");
    if (receiptReset && appForm && receiptCard) {
      receiptReset.addEventListener("click", () => {
        receiptCard.hidden = true;
        appForm.hidden = false;
        appForm.reset();
        assignNewReferenceId();
        syncSelectedOptionUI();
      });
    }

    syncSelectedOptionUI();
    fetchLiveBtcRate();

    attachFormHandler("application-form", "application-form-status", true, (payload) => {
      if (!appForm || !receiptCard) return;
      const waHref = document.getElementById("checkout-whatsapp-btn")?.href || "#";
      appForm.hidden = true;
      receiptCard.hidden = false;

      setText("receipt-ref-id", payload.referenceId || currentRefId);
      const tier = siteConfig.membershipTiers.find((t) => t.id === payload.selectedOption);
      const selectedLabel = tier
        ? `${tier.name} Membership (${tier.priceFormatted})`
        : siteConfig.bookingOption?.label || payload.selectedOption;

      setText(
        "receipt-summary",
        `Thank you, ${payload.fullName || "Applicant"}. Your submission and payment screenshot for ${selectedLabel} have been logged with ${management.companyName}.`
      );
      setText(
        "receipt-email-note",
        `Official Management Desk: ${management.email}. Click below to send your payment screenshot directly on WhatsApp with your Reference ID attached.`
      );
      const receiptWa = document.getElementById("receipt-whatsapp-btn");
      if (receiptWa) receiptWa.href = waHref;

      assignNewReferenceId();
    });
  }

  function syncSelectedOptionUI() {
    if (!siteConfig) return;
    const selectEl = document.getElementById("apply-selection");
    if (!selectEl) return;

    const val = selectEl.value;
    const summaryName = document.getElementById("summary-tier-name");
    const summaryPrice = document.getElementById("summary-tier-price");
    const shippingSection = document.getElementById("shipping-section");
    const shippingInputs = shippingSection ? shippingSection.querySelectorAll("input") : [];
    const btcRow = document.getElementById("btc-estimate-row");

    const tier = siteConfig.membershipTiers.find((t) => t.id === val);
    if (tier) {
      summaryName.textContent = `${tier.name} Membership`;
      summaryPrice.textContent = tier.priceFormatted;
      if (shippingSection) shippingSection.style.display = "block";
      shippingInputs.forEach((input) => (input.required = true));

      if (btcRow && btcSpotUsd && tier.price) {
        currentBtcEstimate = (tier.price / btcSpotUsd).toFixed(6);
        btcRow.hidden = false;
        setText("btc-estimate-value", `${currentBtcEstimate} BTC`);
        setText(
          "btc-rate-note",
          `Live spot estimate (~$${Math.round(btcSpotUsd).toLocaleString()} / BTC)`
        );
      } else if (btcRow) {
        currentBtcEstimate = "";
        btcRow.hidden = true;
      }
    } else if (siteConfig.bookingOption && val === siteConfig.bookingOption.id) {
      summaryName.textContent = siteConfig.bookingOption.label;
      summaryPrice.textContent = siteConfig.bookingOption.depositNote;
      if (shippingSection) shippingSection.style.display = "none";
      shippingInputs.forEach((input) => (input.required = false));
      currentBtcEstimate = "";
      if (btcRow) btcRow.hidden = true;
    } else {
      summaryName.textContent = "None selected";
      summaryPrice.textContent = "";
      if (shippingSection) shippingSection.style.display = "block";
      shippingInputs.forEach((input) => (input.required = true));
      currentBtcEstimate = "";
      if (btcRow) btcRow.hidden = true;
    }

    updateCheckoutWhatsAppLink();
  }

  function updateCheckoutWhatsAppLink() {
    const waBtn = document.getElementById("checkout-whatsapp-btn");
    if (!siteConfig || !waBtn) return;

    const name = document.getElementById("apply-name")?.value.trim() || "[Your Name]";
    const email = document.getElementById("apply-email")?.value.trim() || "[Your Email]";
    const phone = document.getElementById("apply-whatsapp")?.value.trim() || "";
    const country = document.getElementById("ship-country")?.value.trim() || "";
    const selectionVal = document.getElementById("apply-selection")?.value || "";
    const txid = document.getElementById("payment-txid")?.value.trim() || "";

    const tier = siteConfig.membershipTiers.find((t) => t.id === selectionVal);
    let optionLabel = "Not specified";
    if (tier) {
      optionLabel = `${tier.name} Membership (${tier.priceFormatted})`;
    } else if (siteConfig.bookingOption && selectionVal === siteConfig.bookingOption.id) {
      optionLabel = siteConfig.bookingOption.label;
    }

    const lines = [
      `Hello ${siteConfig.management.companyName},`,
      `I am submitting payment verification for ${siteConfig.celebrity.name}.`,
      `Reference ID: ${currentRefId}`,
      `Name: ${name}`,
      `Email: ${email}`
    ];

    if (phone) lines.push(`Phone/WhatsApp: ${phone}`);
    lines.push(`Selection: ${optionLabel}`);
    if (currentBtcEstimate) lines.push(`Estimated BTC: ${currentBtcEstimate} BTC`);
    if (tier && country) lines.push(`Shipping Country: ${country}`);
    lines.push(
      txid ? `TXID / Note: ${txid}` : `Note: Attaching my Bitcoin payment screenshot below.`
    );

    waBtn.href = buildWhatsAppUrl(lines.join("\n"));
  }

  function renderManagementPage(config) {
    const { celebrity, management } = config;
    setText("mgmt-company-name", management.companyName);
    setText("mgmt-disclaimer", management.contractDisclaimer);
    setText("anti-impersonation-note", management.antiImpersonationNote || "");
    setText("mgmt-shipping-note", management.shippingNotice);

    const mgmtEmail = document.getElementById("mgmt-email-link");
    if (mgmtEmail) {
      mgmtEmail.href = `mailto:${management.email}`;
      mgmtEmail.textContent = management.email;
    }

    const mgmtWa = document.getElementById("mgmt-whatsapp-link");
    if (mgmtWa) {
      mgmtWa.href = buildWhatsAppUrl(
        `Hello ${management.companyName}, I am contacting the Official Management Desk regarding ${celebrity.name}.`
      );
      mgmtWa.textContent = `+${sanitizeWhatsAppNumber(management.whatsappNumber)}`;
    }

    renderFaqSection(config);
  }

  async function sendToGoogleSheetsWebhook(payload) {
    const webhookUrl = siteConfig?.management?.googleSheetsWebhook;
    if (!webhookUrl) return;
    try {
      await fetch(webhookUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch (err) {
      console.warn("Google Sheets webhook skipped:", err);
    }
  }

  function attachFormHandler(formId, statusId, isMultipart = false, onSuccess = null) {
    const form = document.getElementById(formId);
    const statusEl = document.getElementById(statusId);
    if (!form || !statusEl) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      statusEl.className = "form-status";
      statusEl.textContent = `Submitting to ${siteConfig?.management?.companyName || "Management"}...`;

      const formData = new FormData(form);
      const plainPayload = {
        formType: form.getAttribute("name"),
        submittedAt: new Date().toISOString()
      };
      formData.forEach((value, key) => {
        if (!(value instanceof File) && key !== "bot-field") {
          plainPayload[key] = value;
        } else if (value instanceof File && value.name) {
          plainPayload[key] = `[File attached in Netlify Forms: ${value.name}]`;
        }
      });

      try {
        const fetchOptions = { method: "POST" };
        if (isMultipart) {
          fetchOptions.body = formData;
        } else {
          fetchOptions.headers = { "Content-Type": "application/x-www-form-urlencoded" };
          fetchOptions.body = new URLSearchParams(formData).toString();
        }

        const response = await fetch("/", fetchOptions);
        if (!response.ok) throw new Error(`Submission error (${response.status})`);

        await sendToGoogleSheetsWebhook(plainPayload);

        statusEl.className = "form-status success";
        statusEl.textContent = "Submitted successfully.";
        if (typeof onSuccess === "function") {
          onSuccess(plainPayload);
        } else {
          form.reset();
        }
      } catch (err) {
        console.error(err);
        statusEl.className = "form-status error";
        statusEl.textContent =
          "Automatic form delivery requires live Netlify hosting. Please use the WhatsApp button or Management Email to send your details directly.";
      }
    });
  }

  function initMobileNav() {
    const navToggle = document.getElementById("nav-toggle");
    const siteNav = document.getElementById("site-nav");
    if (!navToggle || !siteNav) return;

    navToggle.addEventListener("click", () => {
      const isOpen = siteNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  async function init() {
    highlightActiveNav();
    initMobileNav();
    initScrollHeader();

    try {
      const res = await fetch("config.json", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load config.json");
      const config = await res.json();
      siteConfig = config;

      applyTheme(config.theme);
      renderSharedChrome(config);

      const page = document.body.dataset.page || "home";
      if (page === "home") renderHomePage(config);
      if (page === "bookings") renderBookingsPage(config);
      if (page === "memberships") renderMembershipsPage(config);
      if (page === "checkout") renderCheckoutPage(config);
      if (page === "management") renderManagementPage(config);

      initScrollReveal();
    } catch (err) {
      console.error("Initialization error:", err);
      setText("nav-brand", "Configuration Error");
      setText(
        "celeb-short-bio",
        "Unable to load config.json. Please serve the site over HTTP/HTTPS (Netlify, GitHub Pages, or a local server)."
      );
      initScrollReveal();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();