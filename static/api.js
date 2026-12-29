/* Everything the page asks of app.py. */
const api = (() => {
  async function call(method, url, body) {
    let r;
    try {
      r = await fetch(url, {method, headers: {'Content-Type': 'application/json'}, body: method === 'GET' ? undefined : JSON.stringify(body ?? {})});
    } catch { throw {show: 'The app is not running. Start it again in Terminal.'}; }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw {show: data.message || 'Server error ' + r.status};
    return data;
  }

  /* Read a streamed answer: one JSON object per line. */
  async function events(url, body, signal, handle) {
    let r;
    try {
      r = await fetch(url, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body), signal});
    } catch (e) { throw signal?.aborted ? e : {show: 'The app is not running. Start it again in Terminal.'}; }
    if (!r.ok) throw {show: 'Server error ' + r.status};
    const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    for (;;) {
      const {done, value} = await reader.read();
      if (done) return;
      buffer += value;
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        const e = JSON.parse(line);
        if (e.type === 'error') throw {show: e.message};
        handle(e);
      }
    }
  }

  /* One chat answer. messages: [{role, content}], starting with the system message. */
  async function sample(messages, {signal, onText, onTasks} = {}) {
    let text = '', end;
    try {
      await events('/api/chat', {messages}, signal, e => {
        if (e.type === 'text') { text += e.text; onText?.({text}); }
        if (e.type === 'tasks') onTasks?.(e.tasks);
        if (e.type === 'done') end = e;
      });
      if (!end) throw {show: 'The answer stopped early. Try again.'};
    } catch (e) { throw {show: e.show, text}; }
    return {text, truncated: end.truncated};
  }
  sample.plan = async (prompt, {signal} = {}) => {
    let plan;
    await events('/api/plan', {prompt}, signal, e => { if (e.type === 'plan') plan = e.plan; });
    return plan;
  };

  return {
    sample,
    load: () => call('GET', '/api/data'),
    save: (key, value) => call('PUT', '/api/data/' + key, value),
    remove: key => call('DELETE', '/api/data/' + key),
    settings: () => call('GET', '/api/settings'),
    saveSettings: s => call('POST', '/api/settings', s)
  };
})();
