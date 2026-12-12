/* Benny Labs Prizes: Donate Now (PayPal) + Discussion boxes. */
(function () {
  var API = "https://bennylabs-prizes.netlify.app/.netlify/functions/comments";
  var PP = "https://www.paypal.com/donate/?business=BJDAHBAE75AQ6&no_recurring=0&currency_code=USD";
  var PRIZES = [["general", "Where it is needed most (all challenges)"], ["growing-brain", "Growing Brain"], ["tiny-brain", "Tiny Brain"], ["memory-in-the-weights", "Never Forget: Memory in the Weights"], ["long-memory", "Long Memory"], ["learn-from-hurt", "Learn from Hurt"], ["self-teacher", "Self-Teacher"]];
  function el(t, a, kids) { var e = document.createElement(t); for (var k in (a || {})) { if (k === "text") e.textContent = a[k]; else if (k === "html") e.innerHTML = a[k]; else e.setAttribute(k, a[k]); } (kids || []).forEach(function (c) { e.appendChild(c); }); return e; }
  function nameOf(id) { for (var i = 0; i < PRIZES.length; i++) if (PRIZES[i][0] === id) return PRIZES[i][1]; return id; }

  function donate(box) {
    var pre = box.getAttribute("data-prize") || "general";
    var sel = el("select", { id: "dn-" + pre, "aria-label": "Which challenge should your gift support?" });
    PRIZES.forEach(function (p) { var o = el("option", { value: p[0], text: p[1] }); if (p[0] === pre) o.selected = true; sel.appendChild(o); });
    var amt = "36", amts = el("div", { "class": "dn-amts" });
    ["18", "36", "100", "180", "500", ""].forEach(function (v) {
      var b = el("button", { type: "button", "class": "dn-amt" + (v === amt ? " on" : ""), text: v ? "$" + v : "Other" });
      b.onclick = function () { amt = v; [].forEach.call(amts.children, function (x) { x.classList.remove("on"); }); b.classList.add("on"); };
      amts.appendChild(b);
    });
    var go = el("a", { "class": "btn btn-primary dn-go", href: "#", target: "_blank", rel: "noopener", text: "Donate Now →" });
    go.onclick = function () { go.href = PP + "&item_name=" + encodeURIComponent("Benny Labs AI Achievements: " + nameOf(sel.value)) + (amt ? "&amount=" + amt : ""); };
    box.appendChild(el("div", { "class": "dn-card" }, [
      el("div", { "class": "kicker", text: "Support the challenges" }), el("h2", { text: "Donate Now" }),
      el("p", { text: "Gifts pay for the computers that test entries and run these challenges. Choose the challenge your gift should support." }),
      el("label", { "for": "dn-" + pre, "class": "dn-lab", text: "Which challenge should your gift support?" }), sel, amts, go,
      el("p", { "class": "dn-note", text: "Donations are made through PayPal. Gifts are received by Benny Goldstein, founder of Benny Labs Foundation, and are not tax-deductible." })
    ]));
  }

  function api(a, body) { return fetch(API + "?a=" + a, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }); }
  function sess() { return localStorage.getItem("blp-session") || ""; }

  function discussion(box) {
    var prize = box.getAttribute("data-prize") || "general";
    var list = el("div", { "class": "ds-list", text: "Loading the discussion…" });
    var area = el("div", { "class": "ds-area" });
    function load() {
      fetch(API + "?prize=" + prize + "&s=" + encodeURIComponent(sess())).then(function (r) { return r.json(); }).then(function (d) {
        list.innerHTML = "";
        if (!d.comments || !d.comments.length) { list.appendChild(el("p", { "class": "ds-empty", text: "No posts yet. Be the first to start the discussion." })); return; }
        d.comments.forEach(function (c) {
          var meta = el("div", { "class": "ds-meta" }, [el("strong", { text: c.name }), el("span", { text: " · " + new Date(c.at).toLocaleDateString() + (c.edited ? " · edited" : "") })]);
          if (c.mine) {
            var ed = el("button", { type: "button", "class": "ds-edit", text: "Change my post" });
            ed.onclick = function () {
              var t = prompt("Change your post. The new version is shown after it is approved.", c.text);
              if (t === null || !t.trim()) return;
              api("edit", { id: c.id, session: sess(), text: t }).then(function (d) { alert(d.ok ? "Thanks. Your change is waiting for approval." : (d.error || "Something went wrong.")); });
            };
            meta.appendChild(ed);
          }
          list.appendChild(el("div", { "class": "ds-item" }, [meta, el("p", { "class": "ds-text", text: c.text })]));
        });
      }).catch(function () { list.textContent = "The discussion could not be loaded right now."; });
    }
    function signInForm() {
      area.innerHTML = "";
      var email = el("input", { type: "email", maxlength: "120", placeholder: "Your email", "aria-label": "Your email" });
      var go = el("button", { type: "submit", "class": "btn btn-primary", text: "Email me a sign-in link" });
      var msg = el("p", { "class": "ds-msg", role: "status" });
      var f = el("form", { "class": "ds-form" }, [el("p", { "class": "ds-note", text: "Sign in to post. No password: we email you a link, you click it, and you are in." }), email, go, msg]);
      f.onsubmit = function (e) {
        e.preventDefault(); go.disabled = true; msg.textContent = "Sending…";
        api("login", { email: email.value, back: location.pathname + "#discussion" }).then(function (d) {
          go.disabled = false; msg.textContent = d.ok ? "Check your email and click the sign-in link. It works for 30 minutes." : (d.error || "Something went wrong.");
        }).catch(function () { go.disabled = false; msg.textContent = "Could not send. Please try again."; });
      };
      area.appendChild(f);
    }
    function postForm(me) {
      area.innerHTML = "";
      var out = el("button", { type: "button", "class": "ds-edit", text: "Sign out" });
      out.onclick = function () { localStorage.removeItem("blp-session"); signInForm(); load(); };
      var name = el("input", { type: "text", maxlength: "60", placeholder: "Your name, as shown on your posts", "aria-label": "Your name", value: me.name || "" });
      var hp = el("input", { type: "text", name: "website", tabindex: "-1", autocomplete: "off", style: "position:absolute;left:-9999px", "aria-hidden": "true" });
      var text = el("textarea", { rows: "4", maxlength: "3000", placeholder: "Share an idea, a question or a result…", "aria-label": "Your message" });
      var msg = el("p", { "class": "ds-msg", role: "status" });
      var send = el("button", { type: "submit", "class": "btn btn-primary", text: "Post" });
      var f = el("form", { "class": "ds-form" }, [el("div", { "class": "ds-meta" }, [el("span", { text: "Signed in as " + me.email }), out]), name, hp, text, send, msg]);
      f.onsubmit = function (e) {
        e.preventDefault(); send.disabled = true; msg.textContent = "Sending…";
        api("post", { prize: prize, session: sess(), name: name.value, text: text.value, website: hp.value }).then(function (d) {
          send.disabled = false;
          if (!d.ok) { msg.textContent = d.error || "Something went wrong."; return; }
          text.value = ""; msg.textContent = "Thanks! Your post will appear here once it is approved.";
        }).catch(function () { send.disabled = false; msg.textContent = "Could not send. Please try again."; });
      };
      area.appendChild(f);
    }
    box.appendChild(el("div", { "class": "ds-card" }, [
      el("div", { "class": "kicker", text: "Discussion" }), el("h2", { text: prize === "general" ? "Talk about the challenges" : "Talk about " + nameOf(prize) }),
      el("p", { text: "Share ideas, ask about the rules or post your results. Every post is checked before it appears. Your email is never shown." }), list, area
    ]));
    if (sess()) api("me", { session: sess() }).then(function (d) { if (d.ok) postForm(d); else { localStorage.removeItem("blp-session"); signInForm(); } }).catch(signInForm); else signInForm();
    load();
  }

  function signInPage(box) {
    var t = new URLSearchParams(location.search).get("t");
    var msg = el("p", { "class": "ds-msg", role: "status" });
    if (!t) { box.appendChild(el("p", { text: "This page finishes signing you in. Open it from the link in your email." })); return; }
    var go = el("button", { type: "button", "class": "btn btn-primary", text: "Sign in" });
    go.onclick = function () {
      go.disabled = true; msg.textContent = "Signing you in…";
      api("confirm", { t: t }).then(function (d) {
        if (!d.ok) { go.disabled = false; msg.textContent = d.error || "Something went wrong."; return; }
        localStorage.setItem("blp-session", d.session);
        msg.textContent = "You are signed in. Taking you back…";
        location.replace(d.back || "/prizes/");
      }).catch(function () { go.disabled = false; msg.textContent = "Could not sign in. Please try again."; });
    };
    box.appendChild(el("div", { "class": "ds-card" }, [el("h2", { text: "Finish signing in" }), el("p", { text: "Click the button to sign in to Benny Labs AI Achievements on this device." }), go, msg]));
  }

  [].forEach.call(document.querySelectorAll("[data-donate]"), donate);
  [].forEach.call(document.querySelectorAll("[data-discussion]"), discussion);
  [].forEach.call(document.querySelectorAll("[data-signin]"), signInPage);
})();

/* Achievement menu: round icon buttons to every achievement (Benny, Dec 12 2026) */
(function(){
  var A=[["growing-brain","Growing Brain","grows-brain"],["tiny-brain","Tiny Brain","tiny-brain"],["memory-in-the-weights","Never Forget","never-forget"],["long-memory","Long Memory","long-memory"],["learn-from-hurt","Learn from Hurt","learn-from-hurt"],["self-teacher","Self-Teacher","self-teacher"],["brain-splitting","Brain Splitting","brain-splitting"],["fastest-brain","Fastest Brain","fastest-brain"],["short-road","Short Road","short-road"],["good-teacher","Good Teacher","good-teacher"],["fast-learner","Fast Learner","fast-learner"]];
  function run(){
    var path=location.pathname, cur=null;
    A.forEach(function(a){ if(path.indexOf("/prizes/"+a[0]+"/")===0) cur=a[0]; });
    if(!cur) return;
    var main=document.querySelector("main .wrap"); if(!main||document.getElementById("achmenu")) return;
    var css=document.createElement("style");
    css.textContent="#achmenu{margin:6px 0 22px;text-align:center}#achmenu .achall{display:inline-flex;flex-direction:column;align-items:center;text-decoration:none;color:#134e4a;font-weight:800;font-size:1rem;margin-bottom:14px}#achmenu .achall img{width:96px;height:96px;border-radius:50%;object-fit:cover;border:4px solid #0f766e;box-shadow:0 4px 14px rgba(15,118,110,.25);margin-bottom:6px;transition:transform .15s}#achmenu .achrow{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 14px}#achmenu .ach{display:flex;flex-direction:column;align-items:center;width:84px;text-decoration:none;color:#1f2937;font-size:.78rem;font-weight:700;line-height:1.15}#achmenu .ach img{width:62px;height:62px;border-radius:50%;object-fit:cover;border:3px solid #99f6e4;background:#fff;margin-bottom:5px;transition:transform .15s,border-color .15s}#achmenu a:hover img{transform:scale(1.08);border-color:#0f766e}#achmenu .ach.cur img{border-color:#f59e0b;box-shadow:0 0 0 3px #fde68a}#achmenu .ach.cur{color:#92400e}";
    document.head.appendChild(css);
    var m=document.createElement("nav"); m.id="achmenu"; m.setAttribute("aria-label","All AI Achievements");
    var h='<a class="achall" href="/prizes/"><img src="/assets/prizes/prizes-card.webp" alt="">All Achievements</a><div class="achrow">';
    A.forEach(function(a){ h+='<a class="ach'+(a[0]===cur?' cur" aria-current="page':'')+'" href="/prizes/'+a[0]+'/"><img src="/assets/prizes/'+a[2]+'-card.webp" alt="" loading="lazy">'+a[1]+'</a>'; });
    m.innerHTML=h+'</div>';
    var top=main.querySelector(".backwrap")||main.querySelector("p.proj-note");
    if(top&&main.firstElementChild&&top.compareDocumentPosition(main.querySelector(".kicker")||main.querySelector("h1"))&4){ top.parentNode.replaceChild(m,top); }
    else main.insertBefore(m,main.querySelector(".kicker")||main.querySelector("h1")||main.firstChild);
    document.querySelectorAll(".openpill,.openbadge,.tbsoon").forEach(function(e){ e.remove(); });
    var ic=document.createElement("style");
    ic.textContent='img[src*="-icons/"]{background:transparent!important;box-shadow:none!important;border:0!important}img.lbic2{display:block;width:56px;height:56px;margin:0 auto 4px;object-fit:contain}';
    document.head.appendChild(ic);
    var B="/assets/prizes/", HI={"brain-splitting":{"School test":"bs-icons/school-test.png","Messages":"bs-icons/messages.png","Bytes":"bs-icons/bytes.png","Line score":"bs-icons/line-score.png"},"fastest-brain":{"School test":"bs-icons/school-test.png","Size":"tb-icons/sec-size.png","Seconds":"gb-icons/one-clock.webp"}}[cur];
    if(HI) document.querySelectorAll("th").forEach(function(th){ if(th.querySelector("img")) return; var t=(th.firstChild&&th.firstChild.nodeType===3?th.firstChild.nodeValue:"").trim(); if(HI[t]){ var i=document.createElement("img"); i.className="lbic2"; i.alt=""; i.src=B+HI[t]+"?v=1"; th.insertBefore(i,th.firstChild); } });
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",run); else run();
})();
