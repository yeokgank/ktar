(function () {
  var slides = document.querySelectorAll('.slide');
  var cur = document.getElementById('cur');
  var toggle = document.querySelector('.ctrl__toggle');
  var video = document.querySelector('.hero__video');
  var header = document.getElementById('header');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var idx = 0, playing = !reduce, timer = null, INTERVAL = 6000;

  function show(n) {
    idx = (n + slides.length) % slides.length;
    slides.forEach(function (s, i) { s.classList.toggle('is-active', i === idx); });
    cur.textContent = idx + 1;
  }
  function start() { stop(); timer = setInterval(function () { show(idx + 1); }, INTERVAL); }
  function stop() { clearInterval(timer); }
  function setPlaying(on) {
    playing = on;
    toggle.innerHTML = on ? '&#10074;&#10074;' : '&#9654;';
    toggle.setAttribute('aria-label', on ? '일시정지' : '재생');
    if (on) { start(); if (video) video.play().catch(function () {}); }
    else { stop(); if (video) video.pause(); }
  }

  document.querySelector('.ctrl').addEventListener('click', function (e) {
    var act = e.target.getAttribute('data-act');
    if (act === 'prev') show(idx - 1);
    if (act === 'next') show(idx + 1);
    if (act === 'toggle') setPlaying(!playing);
  });

  function onScroll() { header.classList.toggle('is-stuck', window.scrollY > 60); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  setPlaying(playing);

  // 견적 문의 폼: 필수 항목 검사 + 접수 전송.
  // 전송: form[data-endpoint](/api/contact) → CloudFront → Lambda → SES. 운영 도메인에서만 보낸다(kocert 와 같은 구조).
  var form = document.getElementById('inquiryForm');

  // 문의 내용 작성 양식: 문의 분야를 고르면 입력란에 양식 텍스트를 넣는다(참고용, 항목별 필수 아님).
  // 고객이 내용을 작성한 뒤 분야를 바꾸면 작성 내용을 그대로 둔다.
  var GUIDES = {
    certified: ['1. 정부 R&D 과제명 :', '2. 시험 대상 제품 및 기술 :', '3. 과제 종료일 :', '4. 정량적 목표항목 및 목표치 :',
      '5. 시험 장비 보유 여부 (교정 여부 포함) :', '6. 성적서 발급 희망일 :', '7. 기타 문의사항 :'],
    vv: ['1. 정부 R&D 과제명 :', '2. 시험 대상 제품 및 기술 :', '3. 과제 종료일 :', '4. 시험 희망 항목 및 목표치 :',
      '5. 시험 장비 보유 여부 (교정 여부 포함) :', '6. 성적서 발급 희망일 :', '7. 기타 문의사항 :'],
    kc: ['1. 제품명 및 모델명 :', '2. 제품 용도 및 주요 사양 :', '3. 국내 제조 / 해외 수입 여부 :',
      '4. 기존 시험성적서 및 인증서 보유 여부 :', '5. 인증 완료 희망일 :', '6. 기타 문의사항 :'],
    etc: ['1. 문의 분야 :', '2. 제품 및 기술 정보 :', '3. 희망 진행 일정 :', '4. 세부 문의사항 :']
  };
  var typeSel = document.getElementById('inquiryType');
  var msgBox = document.getElementById('inquiryMessage');
  if (typeSel && msgBox) {
    var templates = Object.keys(GUIDES).map(function (k) { return GUIDES[k].join('\n'); });
    // 비어 있거나 양식을 손대지 않은 상태일 때만 교체한다(작성한 내용은 덮어쓰지 않음).
    var isUntouched = function () {
      var v = msgBox.value.trim();
      return v === '' || templates.indexOf(v) !== -1;
    };
    var fillGuide = function () {
      if (!isUntouched()) return;
      var opt = typeSel.options[typeSel.selectedIndex];
      if (!opt || !opt.value) { msgBox.value = ''; return; }
      msgBox.value = GUIDES[opt.getAttribute('data-guide') || 'etc'].join('\n');
    };
    msgBox.placeholder = '문의 분야를 선택하시면 작성 양식이 자동으로 입력됩니다.';
    typeSel.addEventListener('change', fillGuide);
    fillGuide();
  }

  // 동의: 모두 동의 / [필수] 개인정보 수집 및 이용 / [선택] 마케팅 및 제휴 혜택(아코디언: 마케팅 정보 수신,
  // 개인정보 제3자 제공). 각 항목은 기본 미선택·개별 동의/해제. 선택 영역은 기본 접힘이며, 접힌 상태에서도
  // 세부 항목 종류와 동의 개수(n/2)를 요약 줄에 보여주고, 동의한 항목명은 강조한다. 필수 항목만 동의해도 접수 가능.
  var agreeAll = document.querySelector('[data-agree-all]');
  var agrees = document.querySelectorAll('[data-agree]');
  var optAgrees = document.querySelectorAll('[data-agree-opt]');
  var optToggle = document.querySelector('.agree__toggle');
  var optBody = document.getElementById('agreeOpt');
  var optCount = document.querySelector('[data-agree-count]');
  var optLabel = document.querySelector('[data-agree-toggle-label]');
  var setOptOpen = function (open) {
    if (!optToggle || !optBody) return;
    optBody.hidden = !open;
    optToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (optLabel) optLabel.textContent = open ? '접기' : '펼치기';
  };
  var syncAgrees = function () {
    if (agreeAll) agreeAll.checked = Array.prototype.every.call(agrees, function (c) { return c.checked; });
    var n = 0;
    optAgrees.forEach(function (c) {
      if (c.checked) n += 1;
      var state = document.querySelector('[data-agree-state="' + c.name + '"]');
      if (!state) return;
      state.classList.toggle('is-on', c.checked);
    });
    if (optCount) optCount.textContent = '(' + n + '/' + optAgrees.length + ')';
  };
  if (agreeAll) {
    agreeAll.addEventListener('change', function () {
      agrees.forEach(function (c) { c.checked = agreeAll.checked; });
      syncAgrees();
    });
  }
  agrees.forEach(function (c) { c.addEventListener('change', syncAgrees); });
  if (optToggle) {
    optToggle.addEventListener('click', function () { setOptOpen(optBody.hidden); });
  }
  syncAgrees();
  if (form) form.addEventListener('reset', function () { setTimeout(syncAgrees, 0); });

  if (form) {
    var msg = form.querySelector('.form__msg');
    var LIVE_HOSTS = ['ktar.kr', 'www.ktar.kr'];
    var SEND_TIMEOUT_MS = 60000; // 첨부 4MB 업로드 여유
    var MSG_REQUIRED = '필수 항목을 입력해 주세요.';
    var MSG_FORMAT = '연락처·이메일 형식을 확인해 주세요.';
    var MSG_DONE = '문의가 접수되었습니다. 담당자가 확인 후 연락드리겠습니다.';
    var MSG_FAIL = '접수 중 오류가 발생했습니다. 잠시 후 다시 시도하시거나 contact@ktar.kr 로 연락해 주세요.';
    var MSG_PREVIEW = '시안 화면에서는 전송되지 않습니다. 운영 사이트(ktar.kr)에서 접수됩니다.';
    // 첨부 제한은 서버(ktar-infra lambda/contact/lib.mjs)와 같게 유지한다. 서버가 파일 형식까지 다시 확인한다.
    var ATTACH_EXT = ['pdf', 'hwp', 'hwpx', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'];
    var ATTACH_MAX_FILES = 5;
    var ATTACH_MAX_BYTES = 4 * 1024 * 1024;
    var fileInput = form.querySelector('input[type="file"]');
    var fileProblem = function (files) {
      if (files.length > ATTACH_MAX_FILES) return '첨부파일은 최대 ' + ATTACH_MAX_FILES + '개까지 보낼 수 있습니다.';
      var bad = files.find(function (f) {
        var dot = f.name.lastIndexOf('.');
        return dot < 0 || ATTACH_EXT.indexOf(f.name.slice(dot + 1).toLowerCase()) === -1;
      });
      if (bad) return bad.name + ': PDF · HWP · Word · Excel · PowerPoint 파일만 보낼 수 있습니다.';
      if (files.some(function (f) { return f.size === 0; })) return '빈 파일은 보낼 수 없습니다.';
      var total = files.reduce(function (sum, f) { return sum + f.size; }, 0);
      return total > ATTACH_MAX_BYTES ? '첨부파일 합계가 4MB를 넘습니다. 파일을 줄여 주세요.' : '';
    };
    var toAttachment = function (file) {
      return new Promise(function (resolve, reject) {
        var r = new FileReader();
        r.onload = function () {
          var url = String(r.result);
          resolve({ name: file.name, data: url.slice(url.indexOf(',') + 1) });
        };
        r.onerror = function () { reject(r.error); };
        r.readAsDataURL(file);
      });
    };
    var invalidMessage = function (el) {
      if (el.validity.customError) return el.validationMessage;
      return el.validity.valueMissing ? MSG_REQUIRED : MSG_FORMAT;
    };
    var buildPayload = function (attachments) {
      var value = function (name) { return form.elements[name].value.trim(); };
      var checked = function (name) { return form.elements[name].checked; };
      return {
        kind: form.getAttribute('data-kind'),
        type: value('type'), company: value('company'), name: value('name'),
        tel: value('tel'), email: value('email'), message: value('message'),
        consent: checked('agree_privacy'),
        agree_marketing: checked('agree_marketing'),
        agree_thirdparty: checked('agree_thirdparty'),
        _gotcha: value('_gotcha'),
        attachments: attachments
      };
    };
    var say = function (text, isError) {
      msg.textContent = text;
      msg.hidden = false;
      msg.classList.toggle('is-error', !!isError);
    };
    var syncFiles = function () {
      var problem = fileProblem(Array.from(fileInput.files));
      fileInput.setCustomValidity(problem);
      if (problem) say(problem, true); else msg.hidden = true;
    };
    fileInput.addEventListener('change', syncFiles);
    form.addEventListener('reset', function () { fileInput.setCustomValidity(''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('.submit');
      if (btn.disabled) return;
      if (!form.checkValidity()) {
        // fieldset 도 :invalid 에 걸리므로 입력 요소만 찾는다.
        var bad = form.querySelector('input:invalid, select:invalid, textarea:invalid');
        say(invalidMessage(bad), true);
        bad.focus();
        return;
      }
      if (LIVE_HOSTS.indexOf(location.hostname) === -1) { say(MSG_PREVIEW, false); return; }
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, SEND_TIMEOUT_MS);
      btn.disabled = true;
      msg.hidden = true;
      Promise.all(Array.from(fileInput.files).map(toAttachment))
        .then(function (attachments) {
          return fetch(form.getAttribute('data-endpoint'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(buildPayload(attachments)),
            signal: ctrl.signal
          });
        })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          form.reset();
          say(MSG_DONE, false);
          // 구글광고 전환(리드 양식 제출): 서버 접수 성공 시에만 집계
          if (typeof window.gtag_report_conversion === 'function') window.gtag_report_conversion();
          // GA4 리드 이벤트: 관리 화면에서 '주요 이벤트'로 표시하면 문의 건수로 집계된다
          if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { send_to: 'G-M7KRMC4BJ8', form_name: 'quote' });
        })
        .catch(function () { say(MSG_FAIL, true); })
        .then(function () { clearTimeout(timer); btn.disabled = false; });
    });
  }
})();
