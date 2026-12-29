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

  function install() {
    clearSecrets();

    window.HE_MmSmsCfg = function () {
      return { provider: "android", sid: "", token: "", from: "", twilioSid: "", twilioToken: "", sim: "1" };
    };

    window.HE_MmSendSms = function (phone, message, done) {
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
