// Playwright 定位：优先项目依赖，其次本机预装路径（沙盒/CI 兼容）
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require('/opt/yb/runtimes/node/24/lib/node_modules/playwright'); }
})();
const fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage();
 await p.goto('about:blank');
 const r=await p.evaluate(()=>{
  const S=(a,b)=>{try{return CSS.supports(a,b)}catch{return false}};
  const S1=(s)=>{try{return CSS.supports(s)}catch{return false}};
  const css={
   'd:path (AVD morph)':S('d','path("M0 0 L1 1")'),
   'interpolate-size':S('interpolate-size','allow-keywords'),
   'calc-size':S('width','calc-size(auto, size + 10px)'),
   'field-sizing':S('field-sizing','content'),
   'anchor-name':S('anchor-name','--a'),
   'position-anchor':S('position-anchor','--a'),
   'anchor()':S1('top: anchor(bottom)'),
   'view-transition-name':S('view-transition-name','card'),
   'transition-behavior':S('transition-behavior','allow-discrete'),
   'light-dark()':S1('color: light-dark(black, white)'),
   'color-mix()':S1('color: color-mix(in srgb, red 20%, white)'),
   'content-visibility':S('content-visibility','auto'),
   'text-wrap:balance':S('text-wrap','balance'),
   '@starting-style':S1('opacity: 1'),
   'offset-path:shape()':S1('offset-path: shape("M0 0 L10 10")'),
   'shape()':S1('clip-path: shape("M0 0 L10 10")'),
   'attr() typed':S1('width: attr(data-w px)'),
   'filter:url()':S('filter','url(#x)'),
   'filter:drop-shadow':S('filter','drop-shadow(0 1px 2px black)'),
   'backdrop-filter':S('backdrop-filter','blur(4px)'),
   'container-type':S('container-type','inline-size'),
   ':has()':S1('a:has(b)'),
   '@scope':true,
   'overflow:clip':S('overflow','clip'),
   'scroll-timeline':S('scroll-timeline-name','--s'),
   'animation-timeline':S('animation-timeline','scroll()'),
   '@property':typeof CSS.registerProperty==='function',
   'paint-worklet':!!(CSS.paintWorklet),
   'highlight API':!!(window.Highlight),
  };
  const api={
   'startViewTransition':typeof document.startViewTransition==='function',
   'showModal':typeof HTMLDialogElement.prototype.showModal==='function',
   'showPopover':typeof HTMLElement.prototype.showPopover==='function',
   'registerProperty':typeof CSS.registerProperty==='function',
   'computedStyleMap':typeof Element.prototype.computedStyleMap==='function',
   'Element.animate':typeof Element.prototype.animate==='function',
   'ResizeObserver':typeof ResizeObserver==='function',
   'IntersectionObserver':typeof IntersectionObserver==='function',
   'structuredClone':typeof structuredClone==='function',
   'requestIdleCallback':typeof requestIdleCallback==='function',
   'matchMedia':typeof matchMedia==='function',
   'CSSScopeRule':typeof CSSScopeRule!=='undefined',
   'CSSViewTransitionRule':typeof CSSViewTransitionRule!=='undefined',
   'CSSTypedOM':typeof CSSStyleValue!=='undefined',
   'Navigation API':typeof navigation!=='undefined',
  };
  const media={
   'prefers-reduced-motion':matchMedia('(prefers-reduced-motion: reduce)').matches,
   'prefers-contrast':matchMedia('(prefers-contrast: more)').matches,
   'forced-colors':matchMedia('(forced-colors: active)').matches,
   'pointer:coarse':matchMedia('(pointer: coarse)').matches,
   'color-gamut:p3':matchMedia('(color-gamut: p3)').matches,
   'scripting:enabled':matchMedia('(scripting: enabled)').matches,
  };
  const d=document.createElement('div');d.style.cssText='opacity:0;position:fixed';document.body.appendChild(d);
  const probe=(prop,val)=>{d.style[prop]=val;return d.style[prop]!==''};
  const style={
   'interpolate-size set':probe('interpolateSize','allow-keywords'),
   'field-sizing set':probe('fieldSizing','content'),
   'view-transition-class':probe('viewTransitionClass','x'),
  };
  d.remove();
  return {ua:navigator.userAgent,css,api,media,style};
 });
 fs.writeFileSync('/data/workspace/r46/caps.json',JSON.stringify(r,null,2));
 console.log('UA',r.ua.slice(0,90));
 console.log('\n=== CSS 能力 ===');for(const[k,v]of Object.entries(r.css))console.log(`  ${v?'✅':'  '} ${k}: ${v}`);
 console.log('\n=== API ===');for(const[k,v]of Object.entries(r.api))console.log(`  ${v?'✅':'  '} ${k}: ${v}`);
 console.log('\n=== 媒体 ===');for(const[k,v]of Object.entries(r.media))console.log(`  ${k}: ${v}`);
 console.log('\n=== style 属性 ===');for(const[k,v]of Object.entries(r.style))console.log(`  ${k}: ${v}`);
 await b.close();
})().catch(e=>{console.error('FATAL',e);process.exit(1)});
