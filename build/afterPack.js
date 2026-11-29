// Kwenye Linux (bila wine), weka ikoni na taarifa za toleo kwenye .exe kwa go-winres.
// Kwenye Windows, electron-builder hufanya hivi yenyewe, kwa hiyo hook hii haifanyi kitu.
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
exports.default = async ctx => {
  if (ctx.electronPlatformName !== 'win32' || process.platform === 'win32') return;
  const tool = process.env.GO_WINRES;
  if (!tool || !fs.existsSync(tool)) { console.log('  • go-winres haipo: ikoni ya exe haitabadilishwa'); return; }
  const json = path.join(__dirname, 'winres', 'winres.json');
  for (const f of ['MjueJiraniYako.exe', 'Mjue Jirani Yako.scr']) {
    const p = path.join(ctx.appOutDir, f);
    if (fs.existsSync(p)) { execFileSync(tool, ['patch', '--in', json, '--no-backup', p], { stdio: 'inherit' }); console.log('  • ikoni imewekwa: ' + f); }
  }
};
