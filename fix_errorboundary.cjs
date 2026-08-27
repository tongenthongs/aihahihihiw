const fs = require('fs');
let content = fs.readFileSync('src/components/common/ErrorBoundary.tsx', 'utf8');

const oldStr = `    const reloaded = sessionStorage.getItem('chunk_failed_reloaded') || sessionStorage.getItem('chunk_reload');
    const now = Date.now();
    const lastReload = Number(reloaded || '0');
    if (isChunkOrMountError || !reloaded || now - lastReload > 10000) {
      sessionStorage.setItem('chunk_failed_reloaded', now.toString());
      sessionStorage.setItem('chunk_reload', now.toString());`;

const newStr = `    let reloaded = null;
    let now = Date.now();
    let lastReload = 0;
    try {
      reloaded = sessionStorage.getItem('chunk_failed_reloaded') || sessionStorage.getItem('chunk_reload');
      lastReload = Number(reloaded || '0');
    } catch (e) {}
    
    if (isChunkOrMountError || !reloaded || now - lastReload > 10000) {
      try {
        sessionStorage.setItem('chunk_failed_reloaded', now.toString());
        sessionStorage.setItem('chunk_reload', now.toString());
      } catch (e) {}`;

content = content.replace(oldStr, newStr);
fs.writeFileSync('src/components/common/ErrorBoundary.tsx', content);
