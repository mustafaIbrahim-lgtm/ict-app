/* تطبيق تكنولوجيا المعلومات — ٣ إعدادي | مستر مصطفى إبراهيم */
(function () {
  "use strict";

  var CFG = {
    url: "https://vtwrfgyoxteqctlamrdb.supabase.co",
    key: "sb_publishable_iqgCwFRrC_mtU8yUgy5LlA_9g_AGko9"
  };

  var S = {
    student: LS("ict_student"),
    teacher: LS("ict_teacher"),
    grade: LS("ict_grade"),
    hidden: [],
    cache: {}
  };

  function LS(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function save(k, v) { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) {} }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function normPhone(v) {
    var s = String(v == null ? "" : v).replace(/[^0-9+]/g, "");
    if (s.indexOf("+20") === 0) s = "0" + s.slice(3);
    else if (s.indexOf("0020") === 0) s = "0" + s.slice(4);
    else if (/^20\d{10}$/.test(s)) s = "0" + s.slice(2);
    return s;
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(html) { var d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstElementChild; }
  function toast(msg) {
    var t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ---------- API ---------- */
  function rpc(fn, args) {
    return fetch(CFG.url + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: {
        apikey: CFG.key,
        Authorization: "Bearer " + CFG.key,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(args || {})
    }).then(function (r) {
      if (r.status === 204) return null;
      return r.text().then(function (t) {
        var data = null;
        try { data = t ? JSON.parse(t) : null; } catch (e) { data = t; }
        if (!r.ok) {
          var m = (data && (data.message || data.error_description || data.hint)) || "خطأ في الاتصال بالسيرفر";
          throw new Error(String(m));
        }
        return data;
      });
    });
  }

  /* ---------- content helpers ---------- */
  var LESSONS = (window.ICT && window.ICT.lessons) || [];
  var GRADES = (window.ICT && window.ICT.grades && window.ICT.grades.length) ? window.ICT.grades : [(window.ICT && window.ICT.grade) || {}];
  function currentGrade() {
    for (var i = 0; i < GRADES.length; i++) { if (GRADES[i].id === S.grade) return GRADES[i]; }
    return GRADES[0];
  }
  function setGrade(id) {
    S.grade = id; save("ict_grade", id);
    if (location.hash && location.hash !== "#/") location.hash = "#/";
    else renderHome();
  }
  function lessonById(id) { return LESSONS.filter(function (l) { return l.id === id; })[0] || null; }
  function visibleLessons() {
    var hid = S.hidden || [];
    var g = currentGrade().id;
    return LESSONS.filter(function (l) { return l.grade === g && hid.indexOf(l.id) === -1; });
  }
  function totalPoints(l) { return l.questions.reduce(function (s, q) { return s + q.points; }, 0); }

  /* ---------- header ---------- */
  function setHeader(title, sub, back) {
    $("#pageTitle").textContent = title || "تكنولوجيا المعلومات";
    $("#pageSub").textContent = sub || "الصف الثالث الإعدادي — الترم الأول";
    var b = $("#backBtn");
    b.hidden = !back;
    b.onclick = back ? function () { location.hash = back; } : null;
  }
  function setTab(name) {
    Array.prototype.forEach.call(document.querySelectorAll("#tabbar a"), function (a) {
      a.classList.toggle("active", a.getAttribute("data-tab") === name);
    });
  }

  /* ---------- router ---------- */
  function route() {
    var hash = location.hash.replace(/^#/, "") || "/";
    var parts = hash.split("/").filter(Boolean);
    window.scrollTo(0, 0);
    if (parts[0] === "lesson" && parts[1]) {
      if (parts[2] === "quiz") return renderQuiz(parts[1]);
      return renderLesson(parts[1]);
    }
    if (parts[0] === "me") return renderMe();
    if (parts[0] === ADMIN_PATH) {
      if (!S.teacher || !S.teacher.token) return renderAdminAuth();
      if (parts[1] === "g" && parts[2]) return renderGroup(parts[2]);
      if (parts[1] === "s" && parts[2]) return renderStudentDetail(parts[2]);
      return renderAdmin();
    }
    return renderHome();
  }

  /* ---------- اختيار الصف ---------- */
  function gradeSwitch() {
    if (GRADES.length < 2) return "";
    var cur = currentGrade().id;
    var html = '<div class="gradebar">';
    GRADES.forEach(function (gr) {
      html += '<button class="gbtn' + (gr.id === cur ? " on" : "") + '" data-grade="' + esc(gr.id) + '">' + esc(gr.short || gr.title) + "</button>";
    });
    html += "</div>";
    return html;
  }

  /* ---------- home ---------- */
  function renderHome() {
    var cg = currentGrade();
    setHeader("تكنولوجيا المعلومات", cg.title + " — " + cg.term);
    setTab("home");
    var g = cg;
    var vis = visibleLessons();
    var html = "" +
      '<section class="hero">' +
        '<p class="kicker">' + esc(g.term) + " — " + esc(g.subject) + "</p>" +
        "<h2>" + esc(g.title) + "</h2>" +
        "<p>شرح مبسط وأسئلة من كتاب الوزارة، وتصحيح فوري، ومتابعة درجات لكل طالب.</p>" +
        '<div class="chips"><span class="chip">' + vis.length + " دروس</span>" +
        '<span class="chip">' + esc(g.teacher) + "</span></div>" +
      "</section>" +
      gradeSwitch() +
      (vis[0] ? '<div class="tile" data-go="#/lesson/' + vis[0].id + '">' +
        '<div class="ic">📘</div><div class="tx"><b>المراجعة والحل</b>' +
        "<span>افتح أي درس، اقرأ الشرح، وحل أسئلته من غير حساب</span></div>" +
        '<div class="go">›</div></div>' : "") +
      '<div class="tile" data-go="#/me">' +
        '<div class="ic">👤</div><div class="tx"><b>حسابي</b>' +
        "<span>سجّل اسمك وكودك، وتابع درجاتك وأنت في مجموعتك</span></div>" +
        '<div class="go">›</div></div>';

    html += '<div class="card"><h2>الدروس</h2>';
    vis.forEach(function (l) {
      html += '<div class="tile" data-go="#/lesson/' + l.id + '">' +
        '<div class="ic">' + l.order + "</div>" +
        '<div class="tx"><b>' + esc(l.title) + "</b><span>" + esc(l.summary) + "</span></div>" +
        '<div class="go">›</div></div>';
    });
    html += "</div>";
    $("#app").innerHTML = html;
    bindGo();
  }

  function bindGo() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-go]"), function (n) {
      n.addEventListener("click", function () { location.hash = n.getAttribute("data-go"); });
    });
  }

  /* ---------- lesson ---------- */
  function renderLesson(id) {
    var l = lessonById(id);
    if (!l) { $("#app").innerHTML = '<div class="empty">الدرس غير موجود</div>'; return; }
    if (S.hidden && S.hidden.indexOf(id) !== -1) { $("#app").innerHTML = '<div class="empty">الدرس ده مش متاح دلوقتي</div>'; return; }
    setHeader(l.title, l.unit, "#/");
    setTab("home");

    var html = '<div class="tabs">' +
      '<button class="active" data-tab="read">الشرح</button>' +
      '<button data-tab="quiz">اختبر نفسك (' + l.questions.length + " سؤال)</button></div>" +
      '<article class="content card">' + renderBlocks(l.sections) + "</article>" +
      '<button class="btn" id="startQuiz">ابدأ الأسئلة — ' + l.questions.length + " سؤال</button>";
    $("#app").innerHTML = html;
    $("#startQuiz").onclick = function () { location.hash = "#/lesson/" + l.id + "/quiz"; };
    Array.prototype.forEach.call(document.querySelectorAll(".tabs button"), function (b) {
      b.onclick = function () { if (b.getAttribute("data-tab") === "quiz") location.hash = "#/lesson/" + l.id + "/quiz"; };
    });
  }

  function renderBlocks(blocks) {
    var out = "";
    blocks.forEach(function (b) {
      if (b.h) out += "<h3>" + esc(b.h) + "</h3>";
      else if (b.p) out += "<p>" + esc(b.p) + "</p>";
      else if (b.ul) out += "<ul>" + b.ul.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
      else if (b.ol) out += "<ol>" + b.ol.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>";
      else if (b.code) out += '<div class="code">' + esc(b.code) + "</div>";
      else if (b.note) out += '<div class="note">' + esc(b.note) + "</div>";
      else if (b.table) {
        out += "<table><thead><tr>" + b.table.head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") +
          "</tr></thead><tbody>" + b.table.rows.map(function (r) {
            return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>";
          }).join("") + "</tbody></table>";
      }
    });
    return out;
  }

  /* ---------- quiz ---------- */
  var Q = { lessonId: null, answers: {}, submitted: false };

  function renderQuiz(id) {
    var l = lessonById(id);
    if (!l) { $("#app").innerHTML = '<div class="empty">الدرس غير موجود</div>'; return; }
    if (S.hidden && S.hidden.indexOf(id) !== -1) { $("#app").innerHTML = '<div class="empty">الدرس ده مش متاح دلوقتي</div>'; return; }
    if (Q.lessonId !== id || Q.submitted) { Q = { lessonId: id, answers: {}, submitted: false }; }
    setHeader("اختبر نفسك", l.title, "#/lesson/" + id);
    setTab("home");

    var html = '<div class="card"><div class="spread"><b>' + esc(l.title) + "</b>" +
      '<span class="pill info">' + totalPoints(l) + " درجة</span></div>" +
      '<p class="muted" style="margin:6px 0 0">جاوب على الأسئلة، وفي الآخر اضغط «صحّح إجاباتي» وتشوف درجتك والإجابة الصح لكل سؤال.</p></div>';

    l.questions.forEach(function (q, i) {
      html += '<div class="qcard" data-q="' + q.id + '">' +
        '<div class="qhead"><span class="qnum">' + (i + 1) + '</span><div class="qtext">' + esc(q.text) + "</div></div>"; 
      if (q.type === "tf") {
        html += '<div class="opts">' +
          optHtml(q.id, 1, "صح") + optHtml(q.id, 0, "خطأ") + "</div>";
      } else if (q.type === "mcq") {
        html += '<div class="opts">' + q.options.map(function (o, oi) {
          return optHtml(q.id, oi, o);
        }).join("") + "</div>";
      } else {
        html += '<textarea class="short" data-short="' + q.id + '" placeholder="اكتب إجابتك هنا..."></textarea>' +
          '<div class="hint" style="margin-top:4px">' + q.points + " درجات — بيتصحح بالكلمات المفتاحية، وبعدها بيظهرلك الإجابة النموذجية.</div>";
      }
      html += "</div>";
    });

    html += '<div class="submitbar"><div class="inner">' +
      '<div class="count" id="qcount"></div>' +
      '<button class="btn" id="submitQuiz">صحّح إجاباتي</button></div></div>';

    $("#app").innerHTML = html;

    Array.prototype.forEach.call(document.querySelectorAll(".opt"), function (b) {
      b.addEventListener("click", function () {
        var qid = b.getAttribute("data-q");
        var val = b.getAttribute("data-v");
        var qq = l.questions.filter(function (x) { return x.id === qid; })[0];
        Q.answers[qid] = qq && qq.type === "tf" ? val === "1" : Number(val);
        Array.prototype.forEach.call(document.querySelectorAll('.opt[data-q="' + qid + '"]'), function (x) {
          x.classList.remove("sel");
        });
        b.classList.add("sel");
        updateCount(l);
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("textarea.short"), function (t) {
      t.addEventListener("input", function () { Q.answers[t.getAttribute("data-short")] = t.value; updateCount(l); });
    });
    $("#submitQuiz").onclick = function () { submitQuiz(l); };
    updateCount(l);
  }

  function optHtml(qid, val, text) {
    return '<button type="button" class="opt" data-q="' + qid + '" data-v="' + val + '">' +
      '<span class="k">' + (typeof val === "number" && typeof text === "string" && text.length > 6 ? ["أ", "ب", "ج", "د"][val] : "") + "</span>" +
      "<span>" + esc(text) + "</span></button>";
  }

  function updateCount(l) {
    var done = l.questions.filter(function (q) {
      var a = Q.answers[q.id];
      return a !== undefined && a !== null && String(a).trim() !== "";
    }).length;
    var c = $("#qcount");
    if (c) c.textContent = "جاوبت " + done + " من " + l.questions.length;
  }

  function normalizeAr(s) {
    return String(s || "")
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
      .replace(/[\u0623\u0625\u0622]/g, "\u0627")
      .replace(/\u0649/g, "\u064A")
      .replace(/\u0629/g, "\u0647")
      .replace(/[^\u0621-\u064A0-9a-zA-Z ]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function gradeLesson(l) {
    var score = 0, total = 0, correct = 0, wrong = 0, detail = [];
    l.questions.forEach(function (q) {
      total += q.points;
      var a = Q.answers[q.id];
      var ok = false, pts = 0;
      if (q.type === "short") {
        var norm = normalizeAr(a);
        var hits = (q.keywords || []).filter(function (k) { return norm.indexOf(normalizeAr(k)) !== -1; }).length;
        ok = hits >= (q.need || 2);
        if (ok) pts = q.points; else if (hits > 0) pts = 1;
      } else if (q.type === "tf") {
        ok = a === q.answer;
        if (ok) pts = q.points;
      } else {
        ok = a === q.answer;
        if (ok) pts = q.points;
      }
      score += pts;
      if (ok) correct++; else wrong++;
      detail.push({ id: q.id, a: a === undefined ? null : a, o: ok, p: pts });
    });
    return { score: score, total: total, correct: correct, wrong: wrong, detail: detail };
  }

  function submitQuiz(l) {
    Q.submitted = true;
    var res = gradeLesson(l);
    var answersMap = {};
    res.detail.forEach(function (d) { answersMap[d.id] = { a: d.a, o: d.o, p: d.p }; });

    var pct = res.total ? Math.round((res.score / res.total) * 100) : 0;
    setHeader("نتيجتك", l.title, "#/lesson/" + l.id);

    var html = '<div class="scorebox"><div class="big">' + res.score + " / " + res.total + "</div>" +
      '<div class="sub">' + (pct >= 50 ? "برافو! كده كويس، كمّل كده 💪" : "محتاج ترجع للشرح وتحاول تاني") + "</div></div>" +
      '<div class="statgrid">' +
      '<div class="stat"><b style="color:var(--ok)">' + res.correct + '</b><span>صح</span></div>' +
      '<div class="stat"><b style="color:var(--bad)">' + res.wrong + '</b><span>غلط</span></div>' +
      '<div class="stat"><b>' + pct + '%</b><span>النسبة</span></div></div>';

    if (!S.student) {
      html += '<div class="card" style="background:#eff6ff"><b>درجتك محفوظة؟</b>' +
        '<p class="muted" style="margin:6px 0">لو عايز درجتك تتحفظ وتوصل لمستر مصطفى، اعمل حساب بالاسم والكود.</p>' +
        '<button class="btn sm" id="goMe">سجّل حسابي</button></div>';
    }

    html += '<div class="row" style="margin:14px 0 8px"><b style="flex:1">المراجعة</b>' +
      '<button class="btn ghost sm" id="filterWrong">الغلط بس</button></div><div id="answers"></div>' +
      '<div class="row wrap" style="margin-top:14px">' +
      '<button class="btn ghost sm" id="retry">أعد المحاولة</button>' +
      '<button class="btn sm" id="backLesson">رجوع للشرح</button></div>';

    $("#app").innerHTML = html;
    renderAnswers(l, res, false);

    $("#retry").onclick = function () { Q = { lessonId: l.id, answers: {}, submitted: false }; location.hash = "#/lesson/" + l.id + "/quiz"; route(); };
    $("#backLesson").onclick = function () { location.hash = "#/lesson/" + l.id; };
    if ($("#goMe")) $("#goMe").onclick = function () { location.hash = "#/me"; };
    var fw = false;
    $("#filterWrong").onclick = function () { fw = !fw; $("#filterWrong").textContent = fw ? "كل الأسئلة" : "الغلط بس"; renderAnswers(l, res, fw); };

    if (S.student && S.student.token) {
      rpc("ict_save_result", {
        p_token: S.student.token, p_lesson: l.id, p_score: res.score, p_total: res.total,
        p_correct: res.correct, p_wrong: res.wrong, p_answers: answersMap
      }).then(function () { toast("اتحفظت درجتك ✓"); })
        .catch(function (e) { toast("الدرجة اتحفظتش: " + e.message); });
    }
  }

  function renderAnswers(l, res, wrongOnly) {
    var box = $("#answers");
    var out = "";
    res.detail.forEach(function (d, i) {
      if (wrongOnly && d.o) return;
      var q = l.questions.filter(function (x) { return x.id === d.id; })[0];
      out += '<div class="answer ' + (d.o ? "right" : "wrong") + '">' +
        '<div class="spread"><div class="qtext" style="flex:1">' + (i + 1) + ". " + esc(q.text) + "</div>" +
        '<span class="tag">' + (d.o ? "صح" : "غلط") + "</span></div>" +
        "<div class=\"muted\" style=\"margin-top:6px\">إجابتك: " + esc(answerText(q, d.a)) + "</div>" +
        (d.o ? "" : '<div class="muted">الإجابة الصح: ' + esc(answerText(q, correctVal(q))) + "</div>") +
        '<div class="exp">' + esc(q.explain || q.model || "") + "</div></div>";
    });
    box.innerHTML = out || '<div class="empty">مفيش أسئلة في الفلتر ده</div>';
  }

  function correctVal(q) { return q.type === "tf" ? q.answer : q.type === "mcq" ? q.answer : q.model; }
  function answerText(q, a) {
    if (a === null || a === undefined || a === "") return "ماجاوبتش";
    if (q.type === "tf") return a ? "صح" : "خطأ";
    if (q.type === "mcq") return typeof a === "number" && q.options[a] ? q.options[a] : String(a);
    return String(a);
  }

  /* ---------- student ---------- */
  function levelOf(pct) {
    if (pct == null) return null;
    if (pct >= 85) return { t: "ممتاز", c: "ok" };
    if (pct >= 75) return { t: "جيد جدًا", c: "ok" };
    if (pct >= 65) return { t: "جيد", c: "info" };
    if (pct >= 50) return { t: "مقبول", c: "warn" };
    return { t: "محتاج مراجعة", c: "bad" };
  }

  function renderStudentAuth(mode) {
    setHeader("حسابي", "تسجيل الطالب", "#/");
    setTab("me");
    mode = mode || "new";
    var html = '<div class="tabs">' +
      '<button class="' + (mode === "new" ? "active" : "") + '" data-m="new">حساب جديد</button>' +
      '<button class="' + (mode === "login" ? "active" : "") + '" data-m="login">دخول</button></div>';

    if (mode === "new") {
      html += '<div class="card"><h2>اعمل حسابك</h2>' +
        '<label class="field">الاسم<input id="fName" placeholder="اسمك" autocomplete="name"></label>' +
        '<label class="field">رقم الموبايل<input id="fPhone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel"></label>' +
        '<label class="field">الباسورد<input id="fPass" type="password" placeholder="6 حروف أو أرقام على الأقل" autocomplete="new-password"></label>' +
        '<label class="field">كود المجموعة (لو معاك من مستر مصطفى)<input id="fInvite" placeholder="مثال: ABC123" style="text-transform:uppercase"></label>' +
        '<div class="hint">من غير كود مجموعة هتقدر تمتحن وتشوف درجتك ومستواك، بس مستر مصطفى مش هيشوف نتايجك.</div>' +
        '<button class="btn" id="doRegister">تسجيل</button></div>';
    } else {
      html += '<div class="card"><h2>دخول</h2>' +
        '<label class="field">رقم الموبايل<input id="fPhone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel"></label>' +
        '<label class="field">الباسورد<input id="fPass" type="password" autocomplete="current-password"></label>' +
        '<button class="btn" id="doLogin">دخول</button><div id="actSlot"></div></div>';
    }

    $("#app").innerHTML = html;
    Array.prototype.forEach.call(document.querySelectorAll(".tabs button"), function (b) {
      b.onclick = function () { renderStudentAuth(b.getAttribute("data-m")); };
    });

    if (mode === "new") {
      $("#doRegister").onclick = function () {
        var name = $("#fName").value.trim(), phone = normPhone($("#fPhone").value),
            pass = $("#fPass").value, inv = $("#fInvite").value.trim().toUpperCase();
        if (name.length < 3) return toast("اكتب اسمك كامل");
        if (phone.length < 8) return toast("اكتب رقم موبايل صح");
        if (pass.length < 6) return toast("الباسورد 6 حروف على الأقل");
        var btn = $("#doRegister"); btn.disabled = true; btn.textContent = "بيتسجل...";
        rpc("ict_student_register", { p_name: name, p_phone: phone, p_password: pass, p_invite: inv || null })
          .then(function (d) {
            S.student = { token: d.token, code: d.code, name: d.name, group: d.group };
            save("ict_student", S.student);
            renderMe();
          })
          .catch(function (e) { toast(e.message); btn.disabled = false; btn.textContent = "تسجيل"; });
      };
    } else {
      $("#doLogin").onclick = function () {
        var phone = normPhone($("#fPhone").value), pass = $("#fPass").value;
        if (!phone || !pass) return toast("اكتب الرقم والباسورد");
        var btn = $("#doLogin"); btn.disabled = true; btn.textContent = "بيدخل...";
        rpc("ict_teacher_login", { p_phone: phone, p_password: pass }).then(function (r) {
          S.teacher = { token: r.token, phone: phone };
          save("ict_teacher", S.teacher);
          S.student = null; save("ict_student", null);
          btn.disabled = false; btn.textContent = "دخول";
          location.hash = adminBase();
        }).catch(function () {
          rpc("ict_student_login", { p_phone: phone, p_password: pass }).then(function (d) {
            S.student = { token: d.token, code: d.code, name: d.name, group: d.group };
            save("ict_student", S.student);
            btn.disabled = false; btn.textContent = "دخول";
            renderMe();
          }).catch(function (e) { toast(e.message); btn.disabled = false; btn.textContent = "دخول"; });
        });
      };
    }
    if (mode === "login") {
      rpc("ict_teacher_status", {}).then(function (d) {
        if (!d || !d.needs_setup) return;
        var slot = $("#actSlot");
        if (!slot) return;
        slot.innerHTML = '<button class="btn ghost sm" id="goAct" style="margin-top:8px">تفعيل الحساب</button>';
        $("#goAct").onclick = function () { location.hash = adminBase(); };
      }).catch(function () {});
    }
  }

  function renderMe() {
    setHeader("حسابي", "بياناتك ودرجاتك", "#/");
    setTab("me");
    if (!S.student || !S.student.token) return renderStudentAuth();
    $("#app").innerHTML = '<div class="loading">بتحميل بياناتك...</div>';
    rpc("ict_student_me", { p_token: S.student.token }).then(function (d) {
      var results = d.results || [];
      S.hidden = d.hidden_lessons || [];
      var byLesson = {}, sumPct = 0, cnt = 0;
      results.forEach(function (r) {
        var p = r.total ? (r.score / r.total) * 100 : 0;
        if (!byLesson[r.lesson] || p > byLesson[r.lesson].pct) byLesson[r.lesson] = { r: r, pct: p };
      });
      Object.keys(byLesson).forEach(function (k) { sumPct += byLesson[k].pct; cnt++; });
      var avg = cnt ? Math.round(sumPct / cnt) : null;
      var lv = levelOf(avg);

      var html = '<div class="card"><div class="spread"><div><b style="font-size:1.05rem">' + esc(d.name) + "</b>" +
        '<div class="muted">' + (d.group ? "مجموعة: " + esc(d.group) : "من غير مجموعة") + "</div></div>" +
        (lv ? '<span class="pill ' + lv.c + '">' + lv.t + (avg != null ? " — " + avg + "%" : "") + "</span>" : "") +
        "</div>" +
        '<div class="codechip"><span>كودك: <b>' + esc(d.code) + '</b></span><button id="copyCode">نسخ</button></div>' +
        '<div class="hint">الكود ده بيعرّفك في المجموعة.</div>' +
        '<div class="row"><button class="btn ghost sm" id="pwBtn">تغيير الباسورد</button>' +
        '<button class="btn ghost sm" id="logout">خروج</button></div>' +
        '<div id="pwBox" hidden style="margin-top:10px">' +
        '<label class="field">الباسورد القديم<input id="pwOld" type="password"></label>' +
        '<label class="field">الباسورد الجديد<input id="pwNew" type="password"></label>' +
        '<button class="btn sm" id="pwSave">حفظ</button></div></div>';

      html += '<div class="card"><h2>درجاتك</h2>';
      visibleLessons().forEach(function (l) {
        var b = byLesson[l.id];
        html += '<div class="tile" data-go="#/lesson/' + l.id + '">' +
          '<div class="ic">' + (b ? Math.round(b.pct) + "%" : "—") + "</div>" +
          '<div class="tx"><b>' + esc(l.title) + "</b><span>" +
          (b ? b.r.score + " من " + b.r.total + " درجة" : "لسه ماحلّتش") + "</span></div>" +
          '<div class="go">›</div></div>';
      });
      html += "</div>";

      $("#app").innerHTML = html;
      bindGo();
      $("#copyCode").onclick = function () { navigator.clipboard && navigator.clipboard.writeText(d.code); toast("اتنسخ الكود"); };
      $("#logout").onclick = function () { save("ict_student", null); S.student = null; renderStudentAuth(); };
      $("#pwBtn").onclick = function () { $("#pwBox").hidden = !$("#pwBox").hidden; };
      $("#pwSave").onclick = function () {
        rpc("ict_student_change_pass", { p_token: S.student.token, p_old: $("#pwOld").value, p_new: $("#pwNew").value })
          .then(function () { toast("اتغير الباسورد ✓"); $("#pwBox").hidden = true; })
          .catch(function (e) { toast(e.message); });
      };
    }).catch(function (e) {
      if (/token|صلاح|الجلسة/i.test(e.message)) { save("ict_student", null); S.student = null; return renderStudentAuth(); }
      $("#app").innerHTML = '<div class="empty">' + esc(e.message) + "</div>";
    });
  }

  /* ---------- لوحة المتابعة (مسار خاص) ---------- */
  var ADMIN_PATH = "st-7q2m9k";
  var LASTADD = null;

  function adminBase() { return "#/" + ADMIN_PATH; }

  function renderAdmin() {
    if (!S.teacher || !S.teacher.token) return renderAdminAuth();
    setHeader("المتابعة", "المجموعات والطلاب", "#/");
    setTab("");
    $("#app").innerHTML = '<div class="loading">بتحميل...</div>';
    rpc("ict_teacher_overview", { p_token: S.teacher.token }).then(function (d) {
      var groups = d.groups || [];
      var html = '<div class="card"><div class="spread"><div><b>أهلاً ' + esc(d.teacher || "مستر مصطفى") + "</b>" +
        '<div class="muted">' + groups.length + " مجموعة — " + (d.students || 0) + " طالب</div></div>" +
        '<button class="btn ghost sm" id="tOut">خروج</button></div>' +
        '<div class="row" style="margin-top:10px"><button class="btn ghost sm" id="expAll">تصدير كل الدرجات (CSV)</button></div></div>';

      html += '<div class="card"><h2>المجموعات</h2>';
      if (!groups.length) html += '<div class="empty">مفيش مجموعات لسه. اعمل أول مجموعة.</div>';
      groups.forEach(function (g) {
        html += '<div class="tile" data-go="' + adminBase() + '/g/' + g.id + '">' +
          '<div class="ic">👥</div><div class="tx"><b>' + esc(g.name) + "</b><span>" +
          g.students_count + " طالب — " + g.attempts + " محاولة" +
          (g.avg_pct != null ? " — متوسط " + g.avg_pct + "%" : "") + "</span></div>" +
          (g.is_full ? '<span class="pill bad">كاملة</span>' : "") +
          '<div class="go">›</div></div>';
      });
      html += "</div>";

      html += '<div class="card"><h2>مجموعة جديدة</h2>' +
        '<label class="field">اسم المجموعة<input id="gName" placeholder="مثال: مجموعة الأحد 4"></label>' +
        '<button class="btn" id="mkGroup">إنشاء المجموعة</button></div>';

      $("#app").innerHTML = html;
      bindGo();
      $("#tOut").onclick = function () { save("ict_teacher", null); S.teacher = null; renderAdminAuth(); };
      $("#expAll").onclick = function () { exportCsv(null, "كل-الدرجات"); };
      $("#mkGroup").onclick = function () {
        var n = $("#gName").value.trim();
        if (n.length < 2) return toast("اكتب اسم المجموعة");
        var b = $("#mkGroup");
        if (b.disabled) return;
        b.disabled = true; b.textContent = "بيتعمل...";
        rpc("ict_teacher_create_group", { p_token: S.teacher.token, p_name: n })
          .then(function () { toast("اتعملت المجموعة"); renderAdmin(); })
          .catch(function (e) { toast(e.message); b.disabled = false; b.textContent = "إنشاء المجموعة"; });
      };
    }).catch(function (e) {
      if (/token|صلاح|الجلسة/i.test(e.message)) { save("ict_teacher", null); S.teacher = null; return renderAdminAuth(); }
      $("#app").innerHTML = '<div class="empty">' + esc(e.message) + "</div>";
    });
  }

  function renderAdminAuth() {
    setHeader("دخول", "", "#/");
    setTab("");
    $("#app").innerHTML = '<div class="loading">...</div>';
    rpc("ict_teacher_status", {}).then(function (d) {
      var html = "";
      if (!d || !d.needs_setup) { location.hash = "#/me"; return; }
      if (true) {
        html += '<div class="card"><h2>تفعيل أول مرة</h2>' +
          '<p class="muted">ادخل رقمك، وكود التفعيل، واختار باسورد جديد.</p>' +
          '<label class="field">رقم الموبايل<input id="tPhone" inputmode="tel" placeholder="01xxxxxxxxx"></label>' +
          '<label class="field">كود التفعيل<input id="tSetup"></label>' +
          '<label class="field">باسورد جديد (8 حروف على الأقل)<input id="tPass" type="password"></label>' +
          '<label class="field">تأكيد الباسورد<input id="tPass2" type="password"></label>' +
          '<button class="btn" id="doSetup">تفعيل</button></div>';
      }
      $("#app").innerHTML = html;

      if (d && d.needs_setup) {
        $("#doSetup").onclick = function () {
          var phone = normPhone($("#tPhone").value), code = $("#tSetup").value.trim(),
              p1 = $("#tPass").value, p2 = $("#tPass2").value;
          if (p1.length < 8) return toast("الباسورد 8 حروف على الأقل");
          if (p1 !== p2) return toast("الباسوردين مش متطابقين");
          var b = $("#doSetup"); if (b.disabled) return; b.disabled = true;
          rpc("ict_teacher_setup", { p_phone: phone, p_setup_code: code, p_password: p1 })
            .then(function (r) { S.teacher = { token: r.token, phone: phone }; save("ict_teacher", S.teacher); toast("اتفعّل الحساب ✓"); renderAdmin(); })
            .catch(function (e) { toast(e.message); b.disabled = false; });
        };
      }
    }).catch(function (e) { $("#app").innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  }

  function renderGroup(gid) {
    if (!S.teacher || !S.teacher.token) return renderAdminAuth();
    setHeader("المجموعة", "الطلاب والإعدادات", adminBase());
    setTab("");
    $("#app").innerHTML = '<div class="loading">بتحميل المجموعة...</div>';
    rpc("ict_teacher_group", { p_token: S.teacher.token, p_group: gid }).then(function (d) {
      var g = d.group, students = d.students || [], hidden = d.hidden_lessons || [];
      var html = '<div class="card"><div class="spread"><div><b style="font-size:1.05rem">' + esc(g.name) + "</b>" +
        '<div class="muted">' + students.length + " طالب" + (g.is_full ? " — المجموعة كاملة" : "") + "</div></div>" +
        (g.is_full ? '<span class="pill bad">كاملة</span>' : '<span class="pill ok">مفتوحة</span>') + "</div>" +
        '<div class="codechip"><span>كود الدعوة: <b>' + esc(g.invite_code) + '</b></span><button id="copyInv">نسخ</button></div>' +
        '<div class="hint">' + (g.is_full
          ? "المجموعة معلّمة كاملة: أي طالب جديد يجرب الكود هيشوف رسالة إن المجموعة كاملة ومش هيتسجل."
          : "ابعت الكود ده للطلاب عشان يسجلوا ويدخلوا المجموعة تلقائي.") + "</div>" +
        '<div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px">' +
          '<button class="btn ghost sm" id="tglFull">' + (g.is_full ? "افتح التسجيل تاني" : "علّمها كاملة") + "</button>" +
          '<button class="btn ghost sm" id="editG">تعديل الاسم والكود</button>' +
          '<button class="btn ghost sm" id="expG">تصدير الدرجات</button>' +
          '<button class="btn ghost sm" id="delG" style="color:#b91c1c">حذف المجموعة</button>' +
        "</div>" +
        '<div id="editBox" hidden style="margin-top:10px">' +
          '<label class="field">اسم المجموعة<input id="eName" value="' + esc(g.name) + '"></label>' +
          '<label class="field">كود الدعوة<input id="eCode" value="' + esc(g.invite_code) + '"></label>' +
          '<button class="btn sm" id="saveG">حفظ</button></div></div>';

      html += '<div class="card"><h2>الطلاب</h2>';
      if (!students.length) html += '<div class="empty">مفيش طلاب في المجموعة لسه.</div>';
      else {
        html += '<table class="tbl"><thead><tr><th>الطالب</th><th>الكود</th><th>دروس</th><th>متوسط</th></tr></thead><tbody>';
        students.forEach(function (s) {
          html += '<tr class="clickable" data-go="' + adminBase() + '/s/' + s.id + '"><td>' + esc(s.name) + "</td><td>" + esc(s.code) +
            "</td><td>" + s.lessons_solved + " / " + LESSONS.length + "</td><td>" + (s.avg_pct == null ? "—" : s.avg_pct + "%") + "</td></tr>";
        });
        html += "</tbody></table>";
      }
      html += "</div>";

      if (LASTADD && LASTADD.group === gid) {
        html += '<div class="card" style="background:#eff6ff"><b>اتضاف طالب جديد ✓</b>' +
          '<div class="codechip"><span>الكود: <b>' + esc(LASTADD.code) + '</b></span>' +
          '<button id="copyNewCode">نسخ</button></div>' +
          '<div class="codechip" style="background:#1e293b"><span>باسورد مؤقت: <b>' + esc(LASTADD.pass) + '</b></span>' +
          '<button id="copyNewPass">نسخ</button></div>' +
          '<div class="hint">ابعت للطالب الرقم والباسورد المؤقت ده، ويقدر يغيّره بعد الدخول.</div>' +
          '<button class="btn ghost sm" id="clearAdd">تم</button></div>';
      }

      html += '<div class="card"><h2>إضافة طالب</h2>' +
        '<label class="field">اسم الطالب<input id="sName" placeholder="اسم الطالب"></label>' +
        '<label class="field">الموبايل (اختياري)<input id="sPhone" inputmode="tel"></label>' +
        '<button class="btn" id="addStudent">إضافة</button></div>';

      html += '<div class="card"><h2>الدروس الظاهرة للمجموعة</h2>' +
        '<div class="hint">أي درس تخفيه مش هيظهر لطلاب المجموعة دي. الدرجات القديمة بتفضل محفوظة.</div>';
      LESSONS.forEach(function (l) {
        var hid = hidden.indexOf(l.id) !== -1;
        html += '<div class="spread" style="padding:8px 0;border-bottom:1px solid #eef2f7"><span>' + esc(l.title) + "</span>" +
          '<button class="btn ghost sm" data-lesson="' + esc(l.id) + '" data-hide="' + (hid ? "0" : "1") + '">' +
          (hid ? "إظهار" : "إخفاء") + "</button></div>";
      });
      html += "</div>";

      $("#app").innerHTML = html;
      bindGo();
      $("#copyInv").onclick = function () { navigator.clipboard && navigator.clipboard.writeText(g.invite_code); toast("اتنسخ الكود"); };
      if ($("#copyNewCode")) $("#copyNewCode").onclick = function () { navigator.clipboard && navigator.clipboard.writeText(LASTADD.code); toast("اتنسخ"); };
      if ($("#copyNewPass")) $("#copyNewPass").onclick = function () { navigator.clipboard && navigator.clipboard.writeText(LASTADD.pass); toast("اتنسخ"); };
      if ($("#clearAdd")) $("#clearAdd").onclick = function () { LASTADD = null; renderGroup(gid); };

      $("#editG").onclick = function () { $("#editBox").hidden = !$("#editBox").hidden; };
      $("#saveG").onclick = function () {
        var b = $("#saveG"); if (b.disabled) return; b.disabled = true;
        rpc("ict_teacher_edit_group", { p_token: S.teacher.token, p_group: gid, p_name: $("#eName").value.trim(), p_code: $("#eCode").value.trim() })
          .then(function () { toast("اتحفظ ✓"); renderGroup(gid); })
          .catch(function (e) { toast(e.message); b.disabled = false; });
      };
      $("#tglFull").onclick = function () {
        var b = $("#tglFull"); if (b.disabled) return; b.disabled = true;
        rpc("ict_teacher_set_group_full", { p_token: S.teacher.token, p_group: gid, p_full: !g.is_full })
          .then(function () { toast(g.is_full ? "المجموعة اتفتحت للتسجيل" : "المجموعة اتعلّمت كاملة"); renderGroup(gid); })
          .catch(function (e) { toast(e.message); b.disabled = false; });
      };
      $("#expG").onclick = function () { exportCsv(g.name, g.name); };
      $("#delG").onclick = function () {
        var msg = "حذف المجموعة «" + g.name + "» نهائي؟\n\n" +
          "اللي هيحصل:\n" +
          "• المجموعة وكود الدعوة بتاعها هيتشالوا خلاص، ومش هيرجعوا.\n" +
          "• " + students.length + " طالب مسجلين فيها هيفضلوا في حساباتهم، لكن من غير مجموعة.\n" +
          "• درجاتهم ومحاولاتهم هتفضل محفوظة زي ما هي.\n\n" +
          "متأكد؟";
        if (!window.confirm(msg)) return;
        rpc("ict_teacher_delete_group", { p_token: S.teacher.token, p_group: gid })
          .then(function (r) { toast("اتمسحت المجموعة — " + (r.detached_students || 0) + " طالب بقوا بدون مجموعة"); renderAdmin(); })
          .catch(function (e) { toast(e.message); });
      };

      Array.prototype.forEach.call(document.querySelectorAll("[data-lesson]"), function (b) {
        b.onclick = function () {
          var hide = b.getAttribute("data-hide") === "1";
          b.disabled = true;
          rpc("ict_teacher_set_lesson", { p_token: S.teacher.token, p_group: gid, p_lesson: b.getAttribute("data-lesson"), p_hidden: hide })
            .then(function () { renderGroup(gid); })
            .catch(function (e) { toast(e.message); b.disabled = false; });
        };
      });

      $("#addStudent").onclick = function () {
        var n = $("#sName").value.trim(), p = $("#sPhone").value.trim();
        if (n.length < 3) return toast("اكتب اسم الطالب");
        var b = $("#addStudent"); if (b.disabled) return; b.disabled = true; b.textContent = "بيتضاف...";
        rpc("ict_teacher_add_student", { p_token: S.teacher.token, p_group: gid, p_name: n, p_phone: p || null })
          .then(function (r) { LASTADD = { group: gid, code: r.code, pass: r.temp_password }; renderGroup(gid); })
          .catch(function (e) { toast(e.message); b.disabled = false; b.textContent = "إضافة"; });
      };
    }).catch(function (e) {
      if (/token|صلاح|الجلسة/i.test(e.message)) { save("ict_teacher", null); S.teacher = null; return renderAdminAuth(); }
      $("#app").innerHTML = '<div class="empty">' + esc(e.message) + "</div>";
    });
  }

  function renderStudentDetail(sid) {
    if (!S.teacher || !S.teacher.token) return renderAdminAuth();
    setHeader("الطالب", "تفاصيل الدرجات", adminBase());
    setTab("");
    $("#app").innerHTML = '<div class="loading">بتحميل...</div>';
    Promise.all([
      rpc("ict_teacher_student", { p_token: S.teacher.token, p_student: sid }),
      rpc("ict_teacher_overview", { p_token: S.teacher.token })
    ]).then(function (out) {
      var d = out[0], groups = (out[1] && out[1].groups) || [];
      var s = d.student, results = d.results || [];
      var opts = '<option value="">بدون مجموعة</option>';
      groups.forEach(function (g) {
        opts += '<option value="' + esc(g.id) + '"' + (g.name === s.group ? " selected" : "") + ">" + esc(g.name) + "</option>";
      });

      var html = '<div class="card"><b style="font-size:1.05rem">' + esc(s.name) + "</b>" +
        '<div class="muted">كود: ' + esc(s.code) + (s.phone ? " — " + esc(s.phone) : "") +
        (s.group ? " — " + esc(s.group) : " — من غير مجموعة") + "</div>" +
        '<div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px">' +
          '<button class="btn ghost sm" id="renS">تعديل الاسم</button>' +
          '<button class="btn ghost sm" id="rstS">تصفير المحاولات</button>' +
          '<button class="btn ghost sm" id="delS" style="color:#b91c1c">حذف الطالب</button>' +
        "</div>" +
        '<label class="field" style="margin-top:12px">نقله لمجموعة<select id="mvG">' + opts + "</select></label>" +
        '<button class="btn ghost sm" id="mvBtn">نقل</button></div>';

      if (!results.length) html += '<div class="card"><div class="empty">الطالب لسه ماحلّش أي درس.</div></div>';

      results.forEach(function (r) {
        var l = lessonById(r.lesson);
        var title = l ? l.title : r.lesson;
        var pct = Math.round((r.score / r.total) * 100);
        html += '<div class="card"><div class="spread"><b>' + esc(title) + "</b>" +
          '<span class="pill ' + (pct >= 50 ? "ok" : "bad") + '">' + r.score + " / " + r.total + "</span></div>" +
          '<div class="muted">صح: ' + r.correct + " — غلط: " + r.wrong + " — " + esc(fmtDate(r.at)) + "</div>";

        var wrong = [];
        if (l) {
          l.questions.forEach(function (q) {
            var a = (r.answers || {})[q.id];
            if (a && a.o === false) wrong.push({ q: q, a: a });
          });
        }
        if (wrong.length) {
          html += '<div class="sep"></div><b style="font-size:.85rem">الأسئلة اللي غلط فيها:</b>';
          wrong.forEach(function (w) {
            html += '<div class="answer wrong" style="margin-top:8px">' +
              '<div class="qtext" style="font-size:.85rem">' + esc(w.q.text) + "</div>" +
              '<div class="muted" style="margin-top:4px">إجابته: ' + esc(answerText(w.q, w.a.a)) + "</div>" +
              '<div class="muted">الصح: ' + esc(answerText(w.q, correctVal(w.q))) + "</div></div>";
          });
        }
        html += "</div>";
      });

      $("#app").innerHTML = html;

      $("#renS").onclick = function () {
        var v = window.prompt("الاسم الجديد للطالب:", s.name);
        if (v == null) return;
        rpc("ict_teacher_rename_student", { p_token: S.teacher.token, p_student: sid, p_name: v.trim() })
          .then(function () { toast("اتعدّل الاسم ✓"); renderStudentDetail(sid); })
          .catch(function (e) { toast(e.message); });
      };
      $("#mvBtn").onclick = function () {
        var gid = $("#mvG").value || null;
        rpc("ict_teacher_move_student", { p_token: S.teacher.token, p_student: sid, p_group: gid })
          .then(function () { toast("اتنقل ✓"); renderStudentDetail(sid); })
          .catch(function (e) { toast(e.message); });
      };
      $("#rstS").onclick = function () {
        if (!window.confirm("تصفير محاولات " + s.name + "؟\n\nكل درجاته هتتمسح، لكن حسابه هيفضل شغال ويقدر يمتحن تاني.")) return;
        rpc("ict_teacher_reset_student", { p_token: S.teacher.token, p_student: sid })
          .then(function (r) { toast("اتمسحت " + r.deleted + " محاولة"); renderStudentDetail(sid); })
          .catch(function (e) { toast(e.message); });
      };
      $("#delS").onclick = function () {
        if (!window.confirm("حذف الطالب " + s.name + " نهائي؟\n\nهيتشال حسابه وكل درجاته ومحاولاته، ومش هيقدر يدخل تاني بالرقم ده. مفيش رجوع.")) return;
        rpc("ict_teacher_delete_student", { p_token: S.teacher.token, p_student: sid })
          .then(function () { toast("اتحذف الطالب"); location.hash = adminBase(); })
          .catch(function (e) { toast(e.message); });
      };
    }).catch(function (e) {
      if (/token|صلاح|الجلسة/i.test(e.message)) { save("ict_teacher", null); S.teacher = null; return renderAdminAuth(); }
      $("#app").innerHTML = '<div class="empty">' + esc(e.message) + "</div>";
    });
  }

  function csvCell(v) {
    var s = String(v == null ? "" : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function exportCsv(groupName, fileLabel) {
    rpc("ict_teacher_export", { p_token: S.teacher.token }).then(function (d) {
      var rows = d.rows || [];
      if (groupName) rows = rows.filter(function (r) { return r.group === groupName; });
      if (!rows.length) return toast("مفيش درجات تتصدّر");
      var head = ["الطالب", "الموبايل", "المجموعة", "الدرس", "الدرجة", "من", "صح", "غلط", "التاريخ"];
      var lines = [head.map(csvCell).join(",")];
      rows.forEach(function (r) {
        var l = lessonById(r.lesson);
        lines.push([r.student, r.phone, r.group, l ? l.title : r.lesson, r.score, r.total, r.correct, r.wrong, fmtDate(r.at)]
          .map(csvCell).join(","));
      });
      var blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "درجات-" + (fileLabel || "المجموعة") + ".csv";
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      toast("اتصدّرت " + rows.length + " محاولة");
    }).catch(function (e) { toast(e.message); });
  }

  function fmtDate(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleDateString("ar-EG", { day: "numeric", month: "long" }) + " — " +
        d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
    } catch (e) { return ""; }
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.getAttribute && t.getAttribute("data-grade")) { setGrade(t.getAttribute("data-grade")); return; }
      t = t.parentNode;
    }
  });

  window.addEventListener("hashchange", route);
  document.addEventListener("DOMContentLoaded", function () { route(); });
})();
