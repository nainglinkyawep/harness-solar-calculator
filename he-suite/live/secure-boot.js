(function () {
  var SECRET_STORE = [
    "HE_SMS_KEY",
    "HE_SMS_SEC",
    "HE_SMS_TWILIO_SID",
    "HE_SMS_TWILIO_TOKEN",
    "HE_SMS_FROM",
    "HE_SMS_PROVIDER",
  ];
  var SECRET_FIELDS = [
    "mm-sms-key",
    "mm-sms-sec",
    "mm-sms-twilio-sid",
    "mm-sms-twilio-token",
    "he-admin-pass",
  ];
  var originalsSaved = false;
  var originalMmSendSms = null;
  var originalMmSmsCfg = null;
  var originalEuLeadSend = null;
  var rewrittenMmSendSms = null;
  var rewrittenMmSmsCfg = null;

  function clearSecrets() {
    SECRET_STORE.forEach(function (key) {
      try { localStorage.removeItem(key); } catch (e) {}
    });
    SECRET_FIELDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && id !== "he-admin-pass") el.value = "";
    });
  }

  function postJson(url, body) {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(function (res) {
      return res.json().catch(function () { return {}; });
    });
  }

  function requestUrl(input) {
    try {
      if (typeof input === "string") return input;
      if (input && typeof input.url === "string") return input.url;
    } catch (e) {}
    return "";
  }

  function isHeSmsUrl(url) {
    return /(?:^|\/)he-sms\.php(?:$|\?)/.test(String(url || ""))
      || String(url || "").indexOf("training.harnessengineering.com/wp-content/he-sms.php") >= 0;
  }

  function installEndUserFetch() {
    if (window.__heEuFetchWrapped) return;
    window.__heEuFetchWrapped = true;
    var nativeFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var url = requestUrl(input);
      if (window.__heEuLeadActive && isHeSmsUrl(url)) {
        var nextInit = init;
        if (!nextInit && input && typeof input !== "string") {
          nextInit = {
            method: input.method,
            headers: input.headers,
            body: input.body,
            credentials: input.credentials,
          };
        }
        return nativeFetch("/api/he-sms", nextInit);
      }
      return nativeFetch(input, init);
    };
  }

  function saveOriginals() {
    if (originalsSaved) return;
    originalMmSendSms = window.HE_MmSendSms;
    originalMmSmsCfg = window.HE_MmSmsCfg;
    originalEuLeadSend = window.HE_EuLeadSend;
    originalsSaved = true;
  }

  function restoreEndUserSms() {
    window.__heEuLeadActive = false;
    if (rewrittenMmSendSms) window.HE_MmSendSms = rewrittenMmSendSms;
    if (rewrittenMmSmsCfg) window.HE_MmSmsCfg = rewrittenMmSmsCfg;
  }

  function deskText() {
    var out = document.getElementById("eu-desk-out");
    return out ? String(out.textContent || out.innerHTML || "") : "";
  }

  function wrapEndUserSend() {
    if (typeof originalEuLeadSend !== "function") return;
    window.HE_EuLeadSend = function () {
      var args = arguments;
      var restored = false;
      function restoreOnce() {
        if (restored) return;
        restored = true;
        restoreEndUserSms();
      }
      window.__heEuLeadActive = true;
      if (typeof originalMmSmsCfg === "function") window.HE_MmSmsCfg = originalMmSmsCfg;
      if (typeof originalMmSendSms === "function") {
        window.HE_MmSendSms = function (phone, message, done) {
          return originalMmSendSms(phone, message, function (res) {
            restoreOnce();
            if (typeof done === "function") done(res);
          });
        };
      }
      var result;
      try {
        result = originalEuLeadSend.apply(this, args);
      } catch (err) {
        restoreOnce();
        throw err;
      }
      // Validation returns before any send. Keep the original SMS function
      // and the he-sms.php proxy until the async customer SMS callback.
      if (deskText().indexOf("ပို့နေသည်") < 0) restoreOnce();
      setTimeout(restoreOnce, 120000);
      return result;
    };
  }

  function install() {
    saveOriginals();
    installEndUserFetch();
    if (window.__heEuLeadActive) {
      wrapEndUserSend();
      return;
    }
    clearSecrets();

    rewrittenMmSmsCfg = function () {
      return { provider: "android", sid: "", token: "", from: "", twilioSid: "", twilioToken: "", sim: "1" };
    };
    window.HE_MmSmsCfg = rewrittenMmSmsCfg;

    rewrittenMmSendSms = function (phone, message, done) {
      done = done || function () {};
      var to = phone;
      try {
        if (typeof HE_MmSmsToE164 === "function") to = HE_MmSmsToE164(phone) || phone;
      } catch (e) {}
      if (!to) {
        done({ ok: false, error: "phone" });
        return;
      }
      postJson("/api/suite-sms", { to: to, message: String(message || "") })
        .then(function (res) {
          done(res && res.ok ? { ok: true, data: res.data, via: res.via } : { ok: false, error: (res && res.error) || "SMS မရ" });
        })
        .catch(function () {
          done({ ok: false, error: "SMS Gate / he-sms.php အသစ် တင်ပါ။ ရုံးဖုန်းမှာ START SERVICE ဖွင့်ထားပါ။" });
        });
    };
    window.HE_MmSendSms = rewrittenMmSendSms;
    wrapEndUserSend();

    window.HE_AdminSaveLead = function () {
      var pass = document.getElementById("he-admin-pass");
      var msg = document.getElementById("he-admin-msg");
      var typed = pass && pass.value ? pass.value : "";
      if (!typed) {
        if (msg) {
          msg.textContent = "Admin password ထည့်ပါ";
          msg.style.color = "#b91c1c";
        }
        return;
      }
      if (msg) {
        msg.textContent = "စစ်ဆေးနေသည်...";
        msg.style.color = "#384";
      }
      postJson("/api/suite-admin", { action: "save_config", password: typed })
        .then(function (res) {
          clearSecrets();
          if (pass) pass.value = "";
          if (!msg) return;
          if (res && res.ok) {
            msg.textContent = res.message || "Lead / SMS သိမ်းပြီး";
            msg.style.color = "#15803d";
          } else {
            msg.textContent = (res && res.message) || "Admin password မမှန်ပါ သို့မဟုတ် ဆာဗာမရောက်ပါ";
            msg.style.color = "#b91c1c";
          }
        })
        .catch(function () {
          if (msg) {
            msg.textContent = "Admin password မမှန်ပါ သို့မဟုတ် ဆာဗာမရောက်ပါ";
            msg.style.color = "#b91c1c";
          }
        });
    };

    window.HE_AdminReset = function () {
      var keyEl = document.getElementById("he-admin-key");
      var passEl = document.getElementById("he-admin-pass");
      var msg = document.getElementById("he-admin-msg");
      var key = "";
      try {
        key = typeof HE_NormKey === "function" ? HE_NormKey(keyEl && keyEl.value ? keyEl.value : "") : String(keyEl && keyEl.value || "").trim();
      } catch (e) {
        key = String(keyEl && keyEl.value || "").trim();
      }
      var typed = passEl && passEl.value ? passEl.value : "";
      if (!typed) {
        if (msg) {
          msg.textContent = "Admin password ထည့်ပါ";
          msg.style.color = "#b91c1c";
        }
        return;
      }
      if (!key) {
        if (msg) {
          msg.textContent = "Key to reset ထည့်ပါ";
          msg.style.color = "#b91c1c";
        }
        return;
      }
      if (msg) {
        msg.textContent = "Reset လုပ်နေသည်...";
        msg.style.color = "#384";
      }
      postJson("/api/suite-admin", { action: "reset", key: key, password: typed })
        .then(function (res) {
          if (passEl) passEl.value = "";
          if (!msg) return;
          if (res && res.ok) {
            msg.textContent = res.message || ("Reset OK: " + key);
            msg.style.color = "#15803d";
            try {
              if (typeof HE_NormKey === "function" && HE_NormKey(localStorage.getItem("HE_LICENSE_KEY") || "") === key && typeof HE_ClearLocalPro === "function") {
                HE_ClearLocalPro();
              }
            } catch (e) {}
          } else {
            msg.textContent = (res && res.message) || "Reset failed";
            msg.style.color = "#b91c1c";
          }
        })
        .catch(function () {
          if (msg) {
            msg.textContent = "Reset failed";
            msg.style.color = "#b91c1c";
          }
        });
    };
  }

  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }
  ready(install);
  [400, 1200, 2500].forEach(function (ms) { setTimeout(install, ms); });
})();
