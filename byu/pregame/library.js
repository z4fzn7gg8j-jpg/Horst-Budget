(()=>{
'use strict';
const node=(t,content)=>{const e=document.createElement(t);if(content)e.textContent=content;return e};
const link=(url,title)=>{const a=node('a',title);a.href=url;a.target='_blank';a.rel='noopener';return a};
const collection=document.getElementById('archive');
for(const item of Object.values(window.ByuPregameArchive||{})){
 const card=node('article');card.id=item.slug;card.dataset.filter=item.kind==='history'?item.tone:'other';
 const img=node('img');img.src=item.image;img.alt=item.photoAlt;img.loading='lazy';img.decoding='async';
 const date=node('p',item.tag);date.className='date';
 const photo=node('small',item.caption+' ');photo.append(link(item.source,item.credit));
 if(item.licenseHref)photo.append(document.createTextNode(' · '),link(item.licenseHref,'License'));
 card.append(img,date,node('h2',item.title),node('p',item.copy),photo,node('br'),link(item.link,'Read the source'));
 if(item.optional)card.append(document.createTextNode(' · '),link(item.optional,'Watch at the publisher'));
 if(/^[A-Za-z0-9_-]{11}$/.test(item.videoId||'')){
  const watch=node('button','Load official highlight');watch.type='button';
  const external=link('https://www.youtube.com/watch?v='+item.videoId,'Watch on YouTube');card.append(node('br'),watch,external);
  watch.onclick=()=>{
   const frame=node('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+item.videoId+'?playsinline=1';
   frame.title='Official BYU highlight: '+item.title;frame.allow='encrypted-media; picture-in-picture; fullscreen';
   frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';watch.replaceWith(frame);
  };
 }
 collection.append(card);
}
const filters=document.getElementById('timelineFilter');
filters?.addEventListener('click',e=>{
 const button=e.target.closest('button[data-filter]');if(!button)return;
 const choice=button.dataset.filter;
 for(const b of filters.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b===button));
 for(const card of collection.querySelectorAll('article'))card.hidden=choice!=='all'&&card.dataset.filter!==choice;
});
})();
