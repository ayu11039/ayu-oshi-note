/* portfolio.js — interactive annual recap and live history */
(function () {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const yearSelect = $('#recapYear');
  const statusSelect = $('#recapStatus');
  const monthSelect = $('#recapMonth');
  const statsBox = $('#recapStats');
  const highlightsBox = $('#recapHighlights');
  const monthsBox = $('#recapMonths');
  const eventList = $('#recapEventList');
  const countLabel = $('#recapResultCount');
  const canvas = $('#recapCanvas');
  const message = $('#recapMessage');
  const timeline = $('#journeyTimeline');
  const summary = $('#journeySummary');
  const memorySearch = $('#memorySearch');
  const memoryResults = $('#memoryResults');
  const downloadButton = $('#recapDownload');
  const shareButton = $('#recapShare');

  if (!yearSelect || !statusSelect || !monthSelect || !canvas || !timeline) return;

  const ctx = canvas.getContext('2d');
  let allEvents = [];
  let selectedYear = '';
  const today = (() => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  })();

  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function dateLabel(date) {
    const [y, m, d] = date.split('-');
    return y + '.' + m + '.' + d;
  }

  function validEvent(e) {
    return e && typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
      typeof e.title === 'string' && e.title.trim();
  }

  function countBy(items, getKey) {
    const counts = new Map();
    items.forEach(item => {
      const key = getKey(item);
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ja'));
  }

  function setMessage(text, isError) {
    if (!message) return;
    message.textContent = text;
    message.classList.toggle('is-error', !!isError);
  }

  function yearlyEvents() {
    return allEvents.filter(e => e.date.slice(0, 4) === selectedYear);
  }

  function currentFilteredEvents() {
    const status = statusSelect.value;
    const month = monthSelect.value;
    return yearlyEvents().filter(e => {
      if (status === 'past' && e.date >= today) return false;
      if (status === 'upcoming' && e.date < today) return false;
      if (month !== 'all' && e.date.slice(5, 7) !== month) return false;
      return true;
    }).sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'ja'));
  }

  function drawSummaryCard(year, events) {
    if (!ctx) return;
    const w = 1200, h = 1500;
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#080d22');
    bg.addColorStop(.52, '#171c3b');
    bg.addColorStop(1, '#080d22');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(1000, 160, 20, 1000, 160, 620);
    glow.addColorStop(0, 'rgba(155,140,255,.34)');
    glow.addColorStop(1, 'rgba(155,140,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(190,210,255,.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(52, 52, w - 104, h - 104);

    const attended = events.filter(e => e.date < today);
    const upcoming = events.filter(e => e.date >= today);
    const venues = countBy(events, e => e.venue && e.venue !== '-' && !/^!_|某所/.test(e.venue) ? e.venue : '');
    const artists = countBy(events.flatMap(e => Array.isArray(e.who) ? e.who : []), x => x);
    const font = 'sans-serif';

    ctx.textBaseline = 'top';
    ctx.fillStyle = '#b9b0ff';
    ctx.font = '700 30px ' + font;
    ctx.fillText('AYU  /  OSHI-KATSU NOTE', 92, 102);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 112px Georgia, serif';
    ctx.fillText(String(year), 88, 184);
    ctx.fillStyle = '#cad6f3';
    ctx.font = '34px ' + font;
    ctx.fillText('ONE YEAR, MANY MEMORIES.', 94, 324);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 150px Georgia, serif';
    ctx.fillText(String(events.length), 88, 452);
    ctx.fillStyle = '#a9b8d2';
    ctx.font = '34px ' + font;
    ctx.fillText('REGISTERED EVENTS', 96, 622);

    const cards = [['開催済み', attended.length], ['開催予定', upcoming.length], ['会場数', venues.length]];
    cards.forEach((item, i) => {
      const x = 88 + i * 350;
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      ctx.fillRect(x, 740, 310, 178);
      ctx.fillStyle = '#b9b0ff';
      ctx.font = '700 25px ' + font;
      ctx.fillText(item[0], x + 24, 770);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 72px Georgia, serif';
      ctx.fillText(String(item[1]), x + 24, 818);
    });

    ctx.fillStyle = '#b9b0ff';
    ctx.font = '700 28px ' + font;
    ctx.fillText('YEARLY HIGHLIGHTS', 94, 1005);
    ctx.fillStyle = '#ffffff';
    ctx.font = '34px ' + font;
    const highlights = [];
    if (artists[0]) highlights.push('出演者  ' + artists[0][0] + '  (' + artists[0][1] + '件)');
    if (venues[0]) highlights.push('会場  ' + venues[0][0] + '  (' + venues[0][1] + '件)');
    if (!highlights.length) highlights.push('イベント記録を追加して、ここに思い出を残そう。');
    highlights.forEach((line, i) => {
      let text = line;
      while (ctx.measureText(text).width > 1010) text = text.slice(0, -2) + '…';
      ctx.fillText(text, 94, 1070 + i * 66);
    });
    ctx.fillStyle = '#a9b8d2';
    ctx.font = '26px ' + font;
    ctx.fillText('@ayu_11039  ·  AYU OSHI-KATSU NOTE', 94, 1370);
    ctx.fillStyle = '#8294b8';
    ctx.font = '20px ' + font;
    ctx.fillText('Based on registered event data · ' + today, 94, 1410);
  }

  function renderStats(events) {
    const past = events.filter(e => e.date < today);
    const upcoming = events.filter(e => e.date >= today);
    const venues = countBy(events, e => e.venue && e.venue !== '-' && !/^!_|某所/.test(e.venue) ? e.venue : '');
    const artists = countBy(events.flatMap(e => Array.isArray(e.who) ? e.who : []), x => x);
    statsBox.replaceChildren();
    [['登録イベント', events.length + '件'], ['開催済み', past.length + '件'], ['開催予定', upcoming.length + '件']].forEach(([label, value]) => {
      const card = element('div', 'recap-stat');
      card.append(element('b', '', value), element('span', '', label));
      statsBox.append(card);
    });

    highlightsBox.replaceChildren();
    [
      ['最多出演者', artists[0] ? artists[0][0] + '（' + artists[0][1] + '件）' : 'データなし'],
      ['よく行った会場', venues[0] ? venues[0][0] + '（' + venues[0][1] + '件）' : 'データなし']
    ].forEach(([label, value]) => {
      const card = element('div', 'recap-highlight');
      card.append(element('small', '', label), element('b', '', value));
      highlightsBox.append(card);
    });
  }

  function renderMonths(events) {
    monthsBox.replaceChildren();
    for (let month = 1; month <= 12; month++) {
      const key = String(month).padStart(2, '0');
      const n = events.filter(e => e.date.slice(5, 7) === key).length;
      const button = element('button', 'recap-month');
      button.type = 'button';
      button.dataset.month = key;
      button.setAttribute('aria-pressed', monthSelect.value === key ? 'true' : 'false');
      button.append(element('b', '', n + '件'), element('span', '', month + '月'));
      button.addEventListener('click', () => {
        monthSelect.value = monthSelect.value === key ? 'all' : key;
        renderRecap();
      });
      monthsBox.append(button);
    }
  }

  function renderEventList(events) {
    eventList.replaceChildren();
    countLabel.textContent = events.length + '件';
    if (!events.length) {
      eventList.append(element('p', 'recap-empty', '条件に一致するイベントはありません。開催状況や月の条件を変えてみてください。'));
      return;
    }
    events.forEach(e => {
      const card = element('article', 'recap-event');
      const top = element('div', 'recap-event-top');
      top.append(element('span', 'recap-event-date', dateLabel(e.date)), element('span', 'recap-event-status', e.date < today ? '開催済み' : '開催予定'));
      card.append(top, element('div', 'recap-event-title', e.title));
      const meta = [e.venue, e.start && e.start !== '-' ? '開演 ' + e.start : '', Array.isArray(e.who) ? e.who.join('・') : ''].filter(Boolean).join('　／　');
      if (meta) card.append(element('div', 'recap-event-meta', meta));
      if (e.url && /^https?:\/\//i.test(e.url)) {
        const a = element('a', '', 'イベンターノートで見る ↗');
        a.href = e.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        card.append(a);
      }
      eventList.append(card);
    });
  }

  function renderRecap() {
    selectedYear = yearSelect.value;
    const events = yearlyEvents();
    const filtered = currentFilteredEvents();
    renderStats(events);
    renderMonths(events);
    renderEventList(filtered);
    drawSummaryCard(selectedYear, events);
    setMessage(selectedYear + '年の' + events.length + '件を集計しています。絞り込み中の表示は' + filtered.length + '件です。', false);
    downloadButton.disabled = !events.length;
    shareButton.disabled = !events.length;
  }

  function renderTimeline() {
    const years = [...new Set(allEvents.map(e => e.date.slice(0, 4)))].sort();
    const first = allEvents[0];
    summary.replaceChildren();
    [
      ['記録開始', first ? first.date.slice(0, 4) + '年' : '—'],
      ['登録イベント', allEvents.length + '件'],
      ['記録した年', years.length + '年分']
    ].forEach(([label, value]) => {
      const box = element('div');
      box.append(element('strong', '', value), element('span', '', label));
      summary.append(box);
    });

    timeline.replaceChildren();
    years.reverse().forEach(year => {
      const list = allEvents.filter(e => e.date.startsWith(year));
      const firstOfYear = list[0];
      const button = element('button', 'journey-row journey-year-btn');
      button.type = 'button';
      button.append(element('span', 'journey-year', year), (() => {
        const track = element('span', 'journey-track');
        track.append(element('b', '', list.length + '件のイベント'), element('small', '', firstOfYear ? firstOfYear.title : ''));
        return track;
      })());
      button.addEventListener('click', () => {
        yearSelect.value = year;
        statusSelect.value = 'all';
        monthSelect.value = 'all';
        renderRecap();
        $('#recap').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      timeline.append(button);
    });
  }

  function renderMemorySearch(query) {
    memoryResults.replaceChildren();
    const q = query.trim().toLocaleLowerCase('ja');
    if (!q) {
      memoryResults.append(element('p', 'recap-empty', 'イベント名・出演者・会場名を入力すると、登録済みの記録を検索できます。'));
      return;
    }
    const matches = allEvents.filter(e => {
      const text = [e.title, e.venue, ...(Array.isArray(e.who) ? e.who : [])].join(' ').toLocaleLowerCase('ja');
      return text.includes(q);
    }).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
    if (!matches.length) {
      memoryResults.append(element('p', 'recap-empty', '一致するイベントがありません。別のキーワードで検索してください。'));
      return;
    }
    matches.forEach(e => {
      const button = element('button', 'memory-result');
      button.type = 'button';
      button.append(element('b', '', e.title), element('span', '', dateLabel(e.date) + (e.venue ? '　／　' + e.venue : '')));
      button.addEventListener('click', () => {
        yearSelect.value = e.date.slice(0, 4);
        statusSelect.value = 'all';
        monthSelect.value = e.date.slice(5, 7);
        renderRecap();
        $('#recap').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      memoryResults.append(button);
    });
  }

  function saveImage() {
    try {
      const link = document.createElement('a');
      link.download = 'Ayu_OshiKatsu_Recap_' + selectedYear + '.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      setMessage(selectedYear + '年の画像を保存しました。', false);
    } catch (error) {
      setMessage('画像を保存できませんでした。ブラウザーのダウンロード設定をご確認ください。', true);
    }
  }

  function shareOnX() {
    const events = yearlyEvents();
    const past = events.filter(e => e.date < today).length;
    const upcoming = events.length - past;
    const text = selectedYear + '年の推し活まとめ！\n登録イベント ' + events.length + '件／開催済み ' + past + '件／開催予定 ' + upcoming + '件\n#推し活 #Ayu推し活ノート';
    const url = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent('https://ayu11039.github.io/ayu-oshi-note/');
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  yearSelect.addEventListener('change', () => {
    monthSelect.value = 'all';
    renderRecap();
  });
  statusSelect.addEventListener('change', renderRecap);
  monthSelect.addEventListener('change', renderRecap);
  downloadButton.addEventListener('click', saveImage);
  shareButton.addEventListener('click', shareOnX);
  memorySearch.addEventListener('input', () => renderMemorySearch(memorySearch.value));

  fetch('./events.json?portfolio=' + Date.now(), { cache: 'no-store' })
    .then(response => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(data => {
      const seen = new Set();
      allEvents = (Array.isArray(data.events) ? data.events : [])
        .filter(validEvent)
        .filter(e => {
          const key = e.url || e.date + '|' + e.title;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .map(e => ({ ...e, date: e.date, title: e.title.trim() }))
        .sort((a, b) => a.date.localeCompare(b.date));

      if (!allEvents.length) throw new Error('イベントデータが0件です');
      const years = [...new Set(allEvents.map(e => e.date.slice(0, 4)))].sort().reverse();
      monthSelect.replaceChildren(element('option', '', 'すべての月'));
      monthSelect.options[0].value = 'all';
      for (let month = 1; month <= 12; month++) {
        const key = String(month).padStart(2, '0');
        const option = element('option', '', month + '月');
        option.value = key;
        monthSelect.append(option);
      }
      yearSelect.replaceChildren(...years.map(year => {
        const option = element('option', '', year + '年');
        option.value = year;
        return option;
      }));
      selectedYear = years.includes(String(new Date().getFullYear())) ? String(new Date().getFullYear()) : years[0];
      yearSelect.value = selectedYear;
      monthSelect.value = 'all';
      renderRecap();
      renderTimeline();
      renderMemorySearch('');
      setMessage('イベントデータを読み込みました（' + allEvents.length + '件）。各ボタンで絞り込み・保存・共有ができます。', false);
    })
    .catch(error => {
      setMessage('イベントデータを読み込めませんでした。ページを再読み込みしてください。詳細: ' + error.message, true);
      eventList.replaceChildren(element('p', 'recap-empty', 'イベントデータを読み込めないため、一覧を表示できません。'));
    });
})();
