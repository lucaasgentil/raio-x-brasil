const urls = process.argv.slice(2);
for (const u of urls) {
  try {
    const r = await fetch(u, { headers: { 'User-Agent': 'raio-x-brasil' }, signal: AbortSignal.timeout(60000) });
    const t = await r.text();
    console.log('=== ' + u + '\n' + r.status + ' ' + t.length + '\n' + t.slice(0, 1500).replace(/\s+/g, ' ') + '\n');
  } catch (e) { console.log('=== ' + u + '\nERRO ' + e.message + '\n'); }
}
