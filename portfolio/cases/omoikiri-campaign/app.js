(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const scenes = window.CASE_SCENES || [], grid = $('#scene-grid'), total = String(scenes.length).padStart(2,'0');
  if (grid) grid.innerHTML = scenes.map(([file,title,label],i) => { const id=String(i+1).padStart(2,'0'); return `<figure class="scene-card reveal"><button type="button" class="image-button" data-full="assets/${file}" data-caption="${title}" aria-label="Открыть изображение ${id}: ${title}"><img src="assets/${file}" alt="${title}" loading="lazy" decoding="async"><span class="expand-mark" aria-hidden="true">↗</span></button><figcaption><div><h3>${title}</h3><p class="scene-label">${label}</p></div><span class="scene-number">${id} / ${total}</span></figcaption></figure>`}).join('');

  const iconPaths = {'↗':'M5 19 19 5M5 5h14v14','↑':'M12 20V4m-6 6 6-6 6 6','↓':'M12 4v16m-6-6 6 6 6-6','↔':'M3 12h18M7 8l-4 4 4 4m10-8 4 4-4 4'};
  const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT), nodes = [];
  while(walker.nextNode()) { const node=walker.currentNode; if(/[↗↑↓↔]/.test(node.textContent)&&!['SCRIPT','STYLE'].includes(node.parentElement.tagName)) nodes.push(node); }
  nodes.forEach(node=>{const span=document.createElement('span');span.textContent=node.textContent;span.innerHTML=span.innerHTML.replace(/[↗↑↓↔]/g,char=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPaths[char]}"/></svg>`);node.replaceWith(...span.childNodes)});

  const range=$('#comparison-range');
  if(range) range.addEventListener('input',()=>{const value=Number(range.value);range.closest('[data-comparison]').style.setProperty('--split',`${value}%`);range.setAttribute('aria-valuetext',`Левая часть занимает ${value} процентов изображения`)});

  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target)}}),{threshold:.06});
  document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let ticking=false;
  const update=()=>{ticking=false;$('.reading-line').style.width=`${Math.min(100,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)*100)}%`;if(!reduced.matches){const progress=Math.max(0,Math.min(1,scrollY/Math.max(1,$('.hero').offsetHeight)));$('.hero-image').style.transform=`translateY(${progress*35}px) scale(1.035)`}};
  addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(update)}},{passive:true});addEventListener('resize',update);update();

  const dialog=$('#image-dialog'),image=$('#lightbox-image');let opener=null;
  document.querySelectorAll('[data-full]').forEach(button=>button.addEventListener('click',()=>{opener=button;image.src=button.dataset.full;image.alt=button.dataset.caption;$('#image-caption').textContent=button.dataset.caption;$('#download-image').href=button.dataset.full;dialog.showModal();document.body.style.overflow='hidden'}));
  $('#close-image').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{const r=dialog.getBoundingClientRect();if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))dialog.close()});
  dialog.addEventListener('close',()=>{document.body.style.overflow='';opener?.focus({preventScroll:true});opener=null});
})();
