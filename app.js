(function () {
  "use strict";
  const K = window.KartuQuest;
  const $ = (id) => document.getElementById(id);
  const ENVELOPE_COLORS = { Food: "#ff6b4a", Transport: "#1faa72", Games: "#f4b942", Shopping: "#146c94" };
  const MISSION_BG = ["#fff3d6", "#e7f6f0", "#ffe9e2", "#e8f2fb"];

  let state;
  try { state = JSON.parse(localStorage.getItem("kartuquest-v1")) || K.createState(50); }
  catch (e) { state = K.createState(50); }
  let card = null;
  let frozen = false;
  let cardBalance = 0;
  let activeSkin = null;

  const tickerItems = ["SWIPE THE DECK", "LOAD THE VIRTUAL CARD", "RIP A SKIN PACK", "USDC ON SOLANA", "GUEST MODE — NO WALLET", "DAILY STREAK", "ENVELOPES: FOOD · TRANSPORT · GAMES · SHOPPING"];
  $("ticker").textContent = (tickerItems.join("  ✦  ") + "  ✦  ").repeat(2);

  function save() { try { localStorage.setItem("kartuquest-v1", JSON.stringify(state)); } catch (e) {} }
  function money(n) { return "$" + Number(n).toFixed(2).replace(/\.00$/, ""); }
  let toastTimer;
  function toast(msg) {
    const t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
  }
  function logApi(html) {
    const li = document.createElement("li"); li.innerHTML = html;
    $("apiLog").prepend(li);
  }

  function confetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = $("confetti"), ctx = c.getContext("2d");
    c.width = innerWidth; c.height = innerHeight;
    const colors = ["#ff6b4a", "#f4b942", "#1faa72", "#146c94", "#ffe9c7"];
    const parts = Array.from({ length: 90 }, () => ({
      x: innerWidth / 2 + (Math.random() - .5) * 260, y: innerHeight * .55,
      vx: (Math.random() - .5) * 11, vy: -Math.random() * 11 - 4,
      s: Math.random() * 9 + 4, r: Math.random() * Math.PI, col: colors[(Math.random() * colors.length) | 0],
    }));
    let frames = 0;
    (function frame() {
      ctx.clearRect(0, 0, c.width, c.height);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.vy += .32; p.r += .12;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.col;
        ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .62); ctx.restore();
      }
      if (++frames < 85) requestAnimationFrame(frame); else ctx.clearRect(0, 0, c.width, c.height);
    })();
  }

  function missionCard(m, behind) {
    const el = document.createElement("article");
    el.className = "mission" + (behind ? " behind" : "");
    el.style.background = MISSION_BG[K.MISSIONS.indexOf(m) % MISSION_BG.length];
    el.innerHTML =
      '<span class="stamp spend">LOAD CARD</span><span class="stamp save">SAVE</span>' +
      '<span class="tag">' + m.tag + "</span>" +
      '<div class="emoji">' + m.emoji + "</div>" +
      "<h3>" + m.title + '</h3><p class="place">' + m.place + "</p>" +
      '<div class="meta"><span class="amount">$' + m.amount + '</span><span class="env">' + m.envelope + " · +" + m.xp + " XP</span></div>";
    return el;
  }

  function renderDeck() {
    const stack = $("stack"); stack.innerHTML = "";
    const current = K.MISSIONS[state.index];
    const next = K.MISSIONS[state.index + 1];
    if (next) stack.appendChild(missionCard(next, true));
    if (current) {
      const el = missionCard(current, false);
      stack.appendChild(el);
      attachDrag(el, current);
    } else {
      const done = document.createElement("article");
      done.className = "mission deck-done";
      done.innerHTML = '<div class="emoji">🏁</div><h3>Deck complete!</h3><p class="place">Loaded ' + money(state.spentUsd) +
        " · Saved " + money(state.savedUsd) + " · " + state.xp + ' XP</p><p><button class="btn btn-primary" id="againBtn" type="button">Play a fresh deck</button></p>';
      stack.appendChild(done);
      $("againBtn").addEventListener("click", () => {
        const keep = { packs: state.packs, collection: state.collection, coins: state.coins, streak: state.streak };
        state = K.createState(50);
        Object.assign(state, keep);
        save(); renderAll(); toast("Fresh deck shuffled. Streak kept 🔥");
      });
    }
    $("deckProgress").textContent = current ? "Mission " + (state.index + 1) + " / " + K.MISSIONS.length : "Deck complete";
    $("saveBtn").disabled = !current;
    $("spendBtn").disabled = !current;
  }

  function decide(direction) {
    const mission = K.MISSIONS[state.index];
    if (!mission) return;
    const before = state.packs;
    const result = K.applySwipe(state, mission, direction);
    if (!result.ok) {
      if (result.error === "OVER_BUDGET") toast("Envelope budget full — only " + money(result.remainingUsd) + " left. Swipe left to save this one.");
      return;
    }
    state = result.state; save(); renderAll();
    if (state.packs > before) { toast("🎁 Pack earned! Rip it in the Collection."); confetti(); }
    else toast(direction === "spend" ? "Loaded " + money(mission.amount) + " into " + mission.envelope + " envelope" : "Saved " + money(mission.amount) + " — future you says thanks");
  }

  function attachDrag(el, mission) {
    let startX = 0, dx = 0, dragging = false;
    el.addEventListener("pointerdown", (e) => { dragging = true; startX = e.clientX; el.setPointerCapture(e.pointerId); el.style.transition = "none"; });
    el.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      dx = e.clientX - startX;
      el.style.transform = "translateX(" + dx + "px) rotate(" + dx / 18 + "deg)";
      el.querySelector(".stamp.spend").style.opacity = Math.max(0, Math.min(1, dx / 90));
      el.querySelector(".stamp.save").style.opacity = Math.max(0, Math.min(1, -dx / 90));
    });
    function end() {
      if (!dragging) return; dragging = false;
      if (Math.abs(dx) > 105) {
        const dir = dx > 0 ? "spend" : "save";
        el.style.transition = "transform .28s ease-in, opacity .28s";
        el.style.transform = "translateX(" + (dx > 0 ? 520 : -520) + "px) rotate(" + (dx > 0 ? 18 : -18) + "deg)";
        el.style.opacity = "0";
        setTimeout(() => decide(dir), 240);
      } else {
        el.style.transition = "transform .3s cubic-bezier(.22,1,.36,1)";
        el.style.transform = "";
        el.querySelectorAll(".stamp").forEach((s) => (s.style.opacity = 0));
      }
      dx = 0;
    }
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }

  function renderStats() {
    $("coinBalance").textContent = state.coins;
    $("xp").textContent = state.xp;
    $("tier").textContent = K.tierFor(state.xp);
    $("saved").textContent = money(state.savedUsd);
    $("packs").textContent = state.packs;
    $("streak").textContent = state.streak;
    $("budgetFill").style.width = Math.min(100, (state.spentUsd / state.budgetUsd) * 100) + "%";
    $("budgetLeft").textContent = money(state.budgetUsd - state.spentUsd) + " left";
    $("packCount").textContent = state.packs > 0 ? state.packs + " pack(s) ready — tap to rip!" : "Earn a pack: swipe 6 missions";
  }

  function renderEnvelopes() {
    $("envelopes").innerHTML = K.ENVELOPES.map((name) => {
      const v = state.envelopes[name] || 0;
      const pct = Math.min(100, (v / state.budgetUsd) * 100);
      return '<div class="envelope"><span>' + name + '</span><span class="bar"><i style="width:' + pct + "%;background:" + ENVELOPE_COLORS[name] + '"></i></span><span>' + money(v) + "</span></div>";
    }).join("");
  }

  function renderSkins() {
    $("skinGrid").innerHTML = K.SKINS.map((skin) => {
      const owned = state.collection.includes(skin.id);
      return '<article class="skin' + (owned ? "" : " locked") + '" style="background:' + skin.color + ";color:" + skin.ink + '">' +
        '<span class="motif">' + (owned ? skin.motif : "🔒") + "</span><b>" + (owned ? skin.name : "Undiscovered skin") + "</b>" +
        "<small>" + skin.rarity + " · " + skin.weight + "% pull" + (owned ? "" : " · locked") + "</small>" +
        (owned ? '<button type="button" data-skin="' + skin.id + '">' + (activeSkin === skin.id ? "✓ On your card" : "Wear on card") + "</button>" : "") +
        "</article>";
    }).join("");
    document.querySelectorAll("[data-skin]").forEach((btn) => btn.addEventListener("click", () => {
      const skin = K.SKINS.find((s) => s.id === btn.dataset.skin);
      activeSkin = skin.id;
      const v = $("vcard");
      v.style.background = skin.color; v.style.color = skin.ink;
      renderSkins(); toast(skin.name + " is now on your virtual card");
    }));
  }

  function renderQuote() {
    const amount = Number($("topupAmount").value);
    const isFirst = cardBalance <= 0;
    const q = K.quoteTopup(amount, isFirst);
    if (!q.ok) {
      $("quote").innerHTML = '<div class="error">Minimum ' + (isFirst ? "first" : "") + " top-up is " + money(q.minUsd || 0) + " (Vibed rule). Raise the amount.</div>";
      return q;
    }
    const newCard = K.quoteNewCard(amount);
    $("quote").innerHTML =
      "<div><dt>Card receives</dt><dd>" + money(q.cardGetsUsd) + "</dd></div>" +
      "<div><dt>Vibed top-up fee (3%)</dt><dd>" + money(q.feeUsd) + "</dd></div>" +
      "<div><dt>You pay for this top-up</dt><dd>" + money(q.chargedUsd) + "</dd></div>" +
      (isFirst && newCard.ok ? '<div class="total"><dt>First day total incl. $20.10 card</dt><dd>' + money(newCard.totalChargedUsd) + "</dd></div>" : "");
    return q;
  }

  function renderAll() { renderDeck(); renderStats(); renderEnvelopes(); renderSkins(); renderQuote(); }

  $("saveBtn").addEventListener("click", () => decide("save"));
  $("spendBtn").addEventListener("click", () => decide("spend"));
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") decide("save");
    if (e.key === "ArrowRight") decide("spend");
  });

  $("packBtn").addEventListener("click", () => {
    const result = K.openPack(state);
    if (!result.ok) { toast("No packs yet — swipe 6 missions to earn one."); return; }
    state = result.state; save();
    const pack = $("packBtn"); pack.classList.remove("shake"); void pack.offsetWidth; pack.classList.add("shake");
    $("reveal").innerHTML = '<div><span class="motif">' + result.skin.motif + '</span><span class="rarity" style="color:' +
      (result.skin.rarity === "Legendary" ? "#c9920e" : result.skin.rarity === "Epic" ? "#ff6b4a" : "#0e7c66") + '">' + result.skin.rarity + "</span><br><b>" +
      result.skin.name + "</b><p>" + (result.duplicate ? "Duplicate → +15 coins" : "New skin unlocked — wear it on your card below") + "</p></div>";
    if (result.skin.rarity === "Epic" || result.skin.rarity === "Legendary") confetti();
    renderAll();
  });

  $("issueBtn").addEventListener("click", () => {
    if (card) { toast("Demo virtual card already issued: " + card.id); return; }
    const res = K.simulateIssueCard("guest_lyso_demo");
    card = res.card;
    $("vcardNumber").textContent = "•••• •••• •••• " + card.last4;
    $("vcardBadge").textContent = "SIMULATION · livemode:false";
    $("freezeBtn").disabled = false;
    $("cardStatus").innerHTML = "Simulated issue: <code>" + card.id + "</code> · activation_pending until first top-up ≥ $10. " + res.note;
    logApi("<b>POST /api/v1/cards</b> → simulated 201 · " + card.id + " · charged $0 (demo)");
    toast("Virtual card issued in simulation — now simulate a top-up");
    renderQuote();
  });

  $("freezeBtn").addEventListener("click", () => {
    if (!card) return;
    frozen = !frozen;
    $("vcard").classList.toggle("frozen", frozen);
    $("freezeBtn").textContent = frozen ? "Unfreeze" : "Freeze";
    logApi("<b>POST /cards/" + card.id + "/" + (frozen ? "freeze" : "unfreeze") + "</b> → simulated status " + (frozen ? "frozen" : "active"));
    toast(frozen ? "Card frozen in simulation — payments blocked" : "Card unfrozen in simulation");
  });

  document.querySelectorAll("[data-amount]").forEach((chip) => chip.addEventListener("click", () => {
    $("topupAmount").value = chip.dataset.amount; renderQuote();
  }));
  $("topupAmount").addEventListener("input", renderQuote);

  $("topupBtn").addEventListener("click", () => {
    if (!card) { toast("Issue the simulated virtual card first."); document.querySelector("#card").scrollIntoView({ behavior: "smooth" }); return; }
    if (frozen) { toast("Card is frozen — unfreeze before topping up."); return; }
    const amount = Number($("topupAmount").value);
    const res = K.simulateTopup({ id: card.id, balance_usd: cardBalance }, amount);
    if (!res.ok) { toast("Below Vibed minimum: " + money(res.minUsd)); return; }
    logApi("<b>POST /cards/" + card.id + "/topup</b> → simulated 202 processing · would charge " + money(res.would_charge_usd) + " live");
    toast("Top-up processing (simulation)…");
    setTimeout(() => {
      cardBalance = K.round2(cardBalance + res.amount_usd);
      card.balance_usd = cardBalance;
      card.activation_pending = false;
      $("vcardBalance").textContent = "$" + cardBalance.toFixed(2);
      $("cardStatus").innerHTML = "Simulated <code>topup.completed</code> webhook received. Card switched on (demo-accelerated; Vibed sandbox takes ~30s, live a few minutes). Balance " + money(cardBalance) + " — simulation only.";
      logApi("<b>webhook topup.completed</b> → simulated · balance " + money(cardBalance));
      confetti(); renderQuote();
    }, 900);
  });

  $("shareBtn").addEventListener("click", () => {
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
    const x = c.getContext("2d");
    x.fillStyle = "#fff6e9"; x.fillRect(0, 0, 1080, 1350);
    x.strokeStyle = "#17233b"; x.lineWidth = 14; x.strokeRect(36, 36, 1008, 1278);
    x.fillStyle = "#ff6b4a"; x.fillRect(36, 36, 1008, 210);
    x.fillStyle = "#fff"; x.font = "900 92px system-ui,sans-serif"; x.fillText("KartuQuest", 80, 165);
    x.fillStyle = "#17233b"; x.font = "800 54px system-ui,sans-serif";
    x.fillText("Swipe today. Spend anywhere.", 80, 345);
    const rows = [
      ["Tier", K.tierFor(state.xp)], ["XP", String(state.xp)],
      ["Loaded to envelopes", money(state.spentUsd)], ["Saved by swiping left", money(state.savedUsd)],
      ["Skins collected", state.collection.length + " / " + K.SKINS.length],
      ["Streak", state.streak + " day(s)"],
    ];
    x.font = "700 46px system-ui,sans-serif";
    rows.forEach((row, i) => {
      const y = 485 + i * 112;
      x.fillStyle = "#5b6579"; x.fillText(row[0], 80, y);
      x.fillStyle = "#17233b"; x.textAlign = "right"; x.fillText(row[1], 1000, y); x.textAlign = "left";
      x.strokeStyle = "#e3d3b4"; x.lineWidth = 4; x.beginPath(); x.moveTo(80, y + 34); x.lineTo(1000, y + 34); x.stroke();
    });
    x.fillStyle = "#0e7c66"; x.font = "900 44px system-ui,sans-serif";
    x.fillText("Virtual card on Solana · Vibed white-label", 80, 1215);
    x.fillStyle = "#5b6579"; x.font = "600 34px system-ui,sans-serif";
    x.fillText("Demo simulation — play the deck, no wallet needed", 80, 1275);
    const a = document.createElement("a");
    a.download = "kartuquest-share.png";
    a.href = c.toDataURL("image/png");
    a.click();
    toast("Share card PNG downloaded");
  });

  renderAll();
})();
