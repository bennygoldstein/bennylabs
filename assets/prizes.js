/* Benny Labs Prizes: Donate Now (PayPal) + Discussion boxes. */
(function () {
  var API = "https://bennylabs-prizes.netlify.app/.netlify/functions/comments";
  var PP = "https://www.paypal.com/donate/?business=BJDAHBAE75AQ6&no_recurring=0&currency_code=USD";
  var PRIZES = [["general", "Where it is needed most (all prizes)"], ["tiny-brain", "Tiny Brain"], ["memory-in-the-weights", "Never Forget: Memory in the Weights"], ["long-memory", "Long Memory"], ["learn-from-hurt", "Learn from Hurt"], ["self-teacher", "Self-Teacher"], ["grows-its-own-brain", "Grows Its Own Brain"]];
  function el(t, a, kids) { var e = document.createElement(t); for (var k in (a || {})) { if (k === "text") e.textContent = a[k]; else if (k === "html") e.innerHTML = a[k]; else e.setAttribute(k, a[k]); } (kids || []).forEach(function (c) { e.appendChild(c); }); return e; }
  function nameOf(id) { for (var i = 0; i < PRIZES.length; i++) if (PRIZES[i][0] === id) return PRIZES[i][1]; return id; }

  function donate(box) {
    var pre = box.getAttribute("data-prize") || "general";
    var sel = el("select", { id: "dn-" + pre, "aria-label": "Which prize should your gift go to?" });
    PRIZES.forEach(function (p) { var o = el("option", { value: p[0], text: p[1] }); if (p[0] === pre) o.selected = true; sel.appendChild(o); });
    var amt = "36", amts = el("div", { "class": "dn-amts" });
    ["18", "36", "100", "180", "500", ""].forEach(function (v) {
      var b = el("button", { type: "button", "class": "dn-amt" + (v === amt ? " on" : ""), text: v ? "$" + v : "Other" });
      b.onclick = function () { amt = v; [].forEach.call(amts.children, function (x) { x.classList.remove("on"); }); b.classList.add("on"); };
      amts.appendChild(b);
    });
    var go = el("a", { "class": "btn btn-primary dn-go", href: "#", target: "_blank", rel: "noopener", text: "Donate Now →" });
    go.onclick = function () { go.href = PP + "&item_name=" + encodeURIComponent("Benny Labs Prizes: " + nameOf(sel.value)) + (amt ? "&amount=" + amt : ""); };
    box.appendChild(el("div", { "class": "dn-card" }, [
      el("div", { "class": "kicker", text: "Support the prizes" }), el("h2", { text: "Donate Now" }),
      el("p", { text: "Every dollar goes into a prize fund, and a prize fund pays the people who beat a record. Choose the prize your gift should go to." }),
      el("label", { "for": "dn-" + pre, "class": "dn-lab", text: "Which prize should your gift go to?" }), sel, amts, go,
      el("p", { "class": "dn-note", text: "Donations are made through PayPal. Gifts are received by Benny Goldstein, founder of Benny Labs Foundation, and are not tax-deductible." })
    ]));
  }

  function discussion(box) {
    var prize = box.getAttribute("data-prize") || "general";
    var mine = JSON.parse(localStorage.getItem("blp-mine") || "{}");
    var me = JSON.parse(localStorage.getItem("blp-me") || "{}");
    var list = el("div", { "class": "ds-list", text: "Loading the discussion…" });
    var name = el("input", { type: "text", maxlength: "60", placeholder: "Your name", "aria-label": "Your name", value: me.name || "" });
    var email = el("input", { type: "email", maxlength: "120", placeholder: "Your email (never shown)", "aria-label": "Your email", value: me.email || "" });
    var hp = el("input", { type: "text", name: "website", tabindex: "-1", autocomplete: "off", style: "position:absolute;left:-9999px", "aria-hidden": "true" });
    var text = el("textarea", { rows: "4", maxlength: "3000", placeholder: "Share an idea, a question or a result…", "aria-label": "Your message" });
    var msg = el("p", { "class": "ds-msg", role: "status" });
    var send = el("button", { type: "submit", "class": "btn btn-primary", text: "Post" });
    var form = el("form", { "class": "ds-form" }, [el("div", { "class": "ds-row" }, [name, email]), hp, text, send, msg]);
    function load() {
      fetch(API + "?prize=" + prize).then(function (r) { return r.json(); }).then(function (d) {
        list.innerHTML = "";
        if (!d.comments || !d.comments.length) { list.appendChild(el("p", { "class": "ds-empty", text: "No posts yet. Be the first to start the discussion." })); return; }
        d.comments.forEach(function (c) {
          var body = el("p", { "class": "ds-text", text: c.text });
          var meta = el("div", { "class": "ds-meta" }, [el("strong", { text: c.name }), el("span", { text: " · " + new Date(c.at).toLocaleDateString() + (c.edited ? " · edited" : "") })]);
          var item = el("div", { "class": "ds-item" }, [meta, body]);
          if (mine[c.id]) {
            var ed = el("button", { type: "button", "class": "ds-edit", text: "Change my post" });
            ed.onclick = function () {
              var t = prompt("Change your post. The new version is shown after it is approved.", c.text);
              if (t === null || !t.trim()) return;
              fetch(API + "?a=edit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: c.id, editKey: mine[c.id], text: t }) })
                .then(function (r) { return r.json(); }).then(function (d) { alert(d.ok ? "Thanks. Your change is waiting for approval." : (d.error || "Something went wrong.")); });
            };
            meta.appendChild(ed);
          }
          list.appendChild(item);
        });
      }).catch(function () { list.textContent = "The discussion could not be loaded right now."; });
    }
    form.onsubmit = function (e) {
      e.preventDefault(); send.disabled = true; msg.textContent = "Sending…";
      fetch(API + "?a=post", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prize: prize, name: name.value, email: email.value, text: text.value, website: hp.value }) })
        .then(function (r) { return r.json(); }).then(function (d) {
          send.disabled = false;
          if (!d.ok) { msg.textContent = d.error || "Something went wrong."; return; }
          if (d.id) { mine[d.id] = d.editKey; localStorage.setItem("blp-mine", JSON.stringify(mine)); }
          localStorage.setItem("blp-me", JSON.stringify({ name: name.value, email: email.value }));
          text.value = ""; msg.textContent = "Thanks! Your post will appear here once it is approved.";
        }).catch(function () { send.disabled = false; msg.textContent = "Could not send. Please try again."; });
    };
    box.appendChild(el("div", { "class": "ds-card" }, [
      el("div", { "class": "kicker", text: "Discussion" }), el("h2", { text: prize === "general" ? "Talk about the prizes" : "Talk about " + nameOf(prize) }),
      el("p", { text: "Share ideas, ask about the rules or post your results. Every post is checked before it appears. Your email is never shown." }), list, form
    ]));
    load();
  }
  [].forEach.call(document.querySelectorAll("[data-donate]"), donate);
  [].forEach.call(document.querySelectorAll("[data-discussion]"), discussion);
})();
