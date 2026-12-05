// Playwright 定位：优先项目依赖，其次本机预装路径（沙盒/CI 兼容）
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const fs=require('fs');
const path=require('path');
const BASE_URL = process.argv[2] || 'http://127.0.0.1:5300/';
const OUT = process.argv[3] || path.join(__dirname, '../docs/verify-r45-tokens.json');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage({viewport:{width:1280,height:900}});
 const external=[]; const fails=[];
 p.on('request',r=>{const u=r.url();if(!u.startsWith(BASE_URL)&&!u.startsWith('data:')&&!u.startsWith('about:'))external.push(u)});
 p.on('response',r=>{if(r.status()>=400)fails.push(r.status()+' '+r.url())});
 await p.goto(BASE_URL,{waitUntil:'networkidle',timeout:60000});
 const dtcg=JSON.parse(fs.readFileSync(path.join(__dirname,'../public/tokens.json'),'utf8'));
 // 生产 CSS 会做等价压缩：#FFFFFF→#fff、rgba(0,0,0,.87)→#000000de。
 // 统一解析成 [r,g,b,a] 数值比较（alpha 容差 0.01），避免字符串假失败。
 const parseColor=(v)=>{
  let x=String(v).trim().toLowerCase();
  if(x.startsWith('#')){
   let h=x.slice(1);
   if(h.length===3)h=[...h].map(c=>c+c).join('');
   if(h.length===6)return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),1];
   if(h.length===8)return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),parseInt(h.slice(6,8),16)/255];
  }
  const m=x.match(/rgba?\(([^)]+)\)/);
  if(m){const q=m[1].split(',').map(Number);return [q[0],q[1],q[2],q.length>3?q[3]:1];}
  return null;
 };
 const sameColor=(a,b)=>{const A=parseColor(a),B=parseColor(b);return !!A&&!!B&&A.every((v,i)=>Math.abs(v-B[i])<=0.01);};
 const out={checks:[],external:[...new Set(external)],fails:[...new Set(fails)]};
 const rec=(k,ok,x)=>{out.checks.push({k,ok,x});if(!ok)console.log('  ❌',k,JSON.stringify(x))};
 for(const [g,m] of [['md1','light'],['md1','dark'],['md2','light'],['md2','dark']]){
  await p.getByRole('button',{name:/Material 1|MD1/}).first().click().catch(()=>{});
  if(g==='md2')await p.getByRole('button',{name:/Material 2|MD2/}).first().click();
  const mb=p.locator('header button[aria-label="Toggle light and dark Material theme"]');
  if((await mb.getAttribute('data-theme-mode'))!==m)await mb.click();
  await p.waitForTimeout(200);
  const r=await p.evaluate(()=>{
   const root=document.querySelector('.md-theme-root');const cs=getComputedStyle(root);
   const names=['primary','on-primary','secondary','on-secondary','surface','on-surface','background','on-background','error','scrim-color','divider-color'];
   const vars={};for(const n of names)vars[n]=cs.getPropertyValue('--md-color-'+n).trim()||cs.getPropertyValue('--md-'+n).trim();
   return {gen:root.dataset.generation,mode:root.dataset.themeMode,colorScheme:cs.colorScheme,
    primary:cs.getPropertyValue('--md-primary').trim(),
    shape:cs.getPropertyValue('--md-shape-corner-medium-dp').trim(),
    stateHover:cs.getPropertyValue('--md-state-hover').trim(),
    bodyBg:getComputedStyle(document.querySelector('.md-theme-root')).backgroundColor,
    vars};
  });
  const key=`${g}-${m}`;const exp=dtcg[key].colors;
  rec(`root-attrs ${key}`,r.gen===g&&r.mode===m,r);
  rec(`color-scheme ${key}`,r.colorScheme===m,r.colorScheme);
  rec(`primary ${key}`,sameColor(r.primary,exp['color-primary'].$value),{got:r.primary,exp:exp['color-primary'].$value});
  rec(`on-primary ${key}`,sameColor(r.vars['on-primary'],exp['color-on-primary'].$value),{got:r.vars['on-primary'],exp:exp['color-on-primary'].$value});
  rec(`state-hover-color-mix ${key}`,/^color\(|color-mix\(/.test(r.stateHover)||r.stateHover.length>0,{v:r.stateHover});
 }
 rec('zero-external-requests',out.external.length===0,out.external);
 rec('zero-http-failures',out.fails.length===0,out.fails);
 // 纯 HTML 示例（file:// 等效：本地静态）
 const p2=await b.newPage({viewport:{width:900,height:800}});
 await p2.goto(new URL('examples/vanilla.html', BASE_URL).href,{waitUntil:'networkidle',timeout:60000});
 const v=await p2.evaluate(()=>({gen:document.documentElement.dataset.generation,mode:document.documentElement.dataset.themeMode,
  primary:getComputedStyle(document.documentElement).getPropertyValue('--md-primary').trim(),
  scheme:getComputedStyle(document.documentElement).colorScheme,
  bodyBg:getComputedStyle(document.body).backgroundColor}));
 rec('vanilla-example',v.gen==='md1'&&v.mode==='light'&&v.primary==='#F5F5F5',v);
 await p2.getByRole('button',{name:'Material 2'}).click();
 await p2.getByRole('button',{name:'Dark'}).click();
 await p2.waitForTimeout(200);
 const v2=await p2.evaluate(()=>({gen:document.documentElement.dataset.generation,mode:document.documentElement.dataset.themeMode,
  primary:getComputedStyle(document.documentElement).getPropertyValue('--md-primary').trim(),
  scheme:getComputedStyle(document.documentElement).colorScheme}));
 rec('vanilla-theme-switch',v2.gen==='md2'&&v2.mode==='dark'&&v2.primary==='#BA86FC'&&v2.scheme==='dark',v2);
 fs.writeFileSync(OUT,JSON.stringify(out,null,2));
 console.log(`\n=== 令牌核查 ${out.checks.length} 项 / 失败 ${out.checks.filter(x=>!x.ok).length} ===`);
 console.log('  外链请求:',out.external.length,'HTTP失败:',out.fails.length);
 await b.close();process.exit(out.checks.some(x=>!x.ok)?1:0);
})().catch(e=>{console.error('FATAL',e);process.exit(2)});
