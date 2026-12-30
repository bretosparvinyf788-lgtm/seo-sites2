const fs = require('fs'), vm = require('vm'), assert = require('assert/strict');
const source = fs.readFileSync(__dirname + '/dist/analytics.js', 'utf8');
function run(hostname, search, saved) {
  const storage = new Map(saved ? [['lgb-qa', '1']] : []), scripts = [];
  const ctx = { URL, URLSearchParams, Date, location: {hostname, search}, window: {},
    sessionStorage: {getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    document: {head:{append:x=>scripts.push(x)},createElement:()=>({}),addEventListener:()=>{}} };
  vm.runInNewContext(source, ctx);
  return {scripts, storage, layer:ctx.window.dataLayer};
}
assert.equal(run('lovegobuyfindsbook.com', '', false).scripts.length, 1);
assert.equal(run('www.lovegobuyfindsbook.com', '', false).scripts.length, 1);
assert.equal(run('lovegobuyfindsbook-git.pages.dev', '', false).scripts.length, 0);
assert.equal(run('lovegobuyfindsbook.bretosparvinyf788.chatgpt.site', '', false).scripts.length, 0);
assert.equal(run('lovegobuyfindsbook.com', '?qa=1', false).scripts.length, 0);
assert.equal(run('lovegobuyfindsbook.com', '', true).scripts.length, 0);
assert.equal(run('lovegobuyfindsbook.com', '?qa=0', true).scripts.length, 1);
assert.equal(run('lovegobuyfindsbook.com', '', false).layer[1][1], 'G-8R1MQ11LCN');
console.log(JSON.stringify({analyticsGuardCases:8,passed:true}));
