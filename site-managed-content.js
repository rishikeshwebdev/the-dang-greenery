(()=>{
 const KEY='dangGreeneryTestContentV1',PRODUCTS='dangGreeneryProductsV1',OFFERS='dangGreeneryOffersV1',CONTACT='dangGreeneryContactV1';let state={},products=null,offers=[],contact={};try{state=JSON.parse(localStorage.getItem(KEY)||'{}')}catch{}try{products=JSON.parse(localStorage.getItem(PRODUCTS)||'null')}catch{}try{offers=JSON.parse(localStorage.getItem(OFFERS)||'[]')}catch{}try{contact=JSON.parse(localStorage.getItem(CONTACT)||'{}')}catch{}
 const setText=(selector,value)=>{if(!value)return;document.querySelectorAll(selector).forEach(el=>el.textContent=value)};
 async function loadCloudMenus(){
  const keys={'veg':'veg','non-veg':'nonveg','dangi-cafe':'cafe'};
  try {
   const {data,error}=await supabaseClient.from('menu_categories').select('slug,image_url').eq('is_active',true);
   if(error) throw error;
   for(const row of data){
    const k=keys[row.slug]; if(!k || !row.image_url) continue;
    const url=new URL(row.image_url); if(url.protocol!=='https:' || url.origin!==new URL(SUPABASE_URL).origin || !url.pathname.startsWith('/storage/v1/object/public/menu-images/')) continue;
    document.querySelectorAll(`[data-managed-menu="${k}"]`).forEach(el=>el.src=url.href);
    document.querySelectorAll(`[data-menu-photo-link="${k}"]`).forEach(el=>el.href=url.href);
    document.querySelectorAll(`[data-menu-download="${k}"]`).forEach(el=>{
     el.href=url.href;
     const filename=row.slug+'-menu.'+(url.pathname.split('.').pop()||'jpg'); el.download=filename;
     el.addEventListener('click',async event=>{event.preventDefault();try{const response=await fetch(url.href);if(!response.ok)throw new Error('Download failed');const blobUrl=URL.createObjectURL(await response.blob());const a=document.createElement('a');a.href=blobUrl;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(blobUrl),30000);}catch{alert('Download failed. Please open See Menu and save the image.');}});
    });
   }
  }catch(error){console.warn('Cloud menu unavailable; showing original menu photos.',error);}
 }
 loadCloudMenus();
 async function loadCloudGallery(){
  const grid=document.querySelector('.gallery-grid');if(!grid)return;
  try{
   const {data,error}=await supabaseClient.from('gallery').select('title,description,image_url,category,sort_order').eq('is_active',true).order('sort_order').order('id');if(error)throw error;
   const originals=Array.from(grid.querySelectorAll('.gallery-item')); originals.forEach(el=>el.hidden=true);
   for(const row of data){
    let url;try{url=new URL(row.image_url,location.href);if(url.protocol!=='https:'||!(url.origin===location.origin||url.origin===new URL(SUPABASE_URL).origin&&url.pathname.startsWith('/storage/v1/object/public/gallery-images/')))continue;}catch{continue;}
    if(!row.image_url)continue;
    const original=row.category==='restaurant'?originals[row.sort_order-1]:null;
    const el=original||document.createElement('button');if(!original){el.className='gallery-item';el.type='button';el.append(document.createElement('img'),document.createElement('span'));el.addEventListener('click',()=>{const lb=document.getElementById('lightbox'),im=document.getElementById('lightboxImg');if(lb&&im){im.src=el.dataset.full;lb.classList.add('open');lb.setAttribute('aria-hidden','false');}});grid.append(el);}
    el.hidden=false;el.dataset.full=url.href;el.setAttribute('aria-label','View '+row.title);const img=el.querySelector('img');img.src=url.href;img.alt=row.title;
    if(row.description||!original){const span=el.querySelector('span');span.removeAttribute('data-en');span.removeAttribute('data-gu');span.textContent=(row.description||row.title)+' ↗';}
   }
  }catch(error){console.warn('Cloud gallery unavailable; showing original gallery.',error);}
 }
 loadCloudGallery();
 if(state.roomPhoto){document.querySelectorAll('.stay-slide').forEach((el,i)=>{if(i===1||el.src.includes('room-preview'))el.src=state.roomPhoto})}if(state.roomPrice){const el=document.getElementById('managedRoomPrice');if(el)el.textContent=state.roomPrice.startsWith('₹')?state.roomPrice:'₹ '+state.roomPrice}if(state.room){const r=state.room;const title=document.querySelector('.stay-copy h2');if(title&&r.name)title.textContent=r.name;if(r.details){const p=document.querySelector('.stay-copy>p');if(p)p.textContent=r.details}const status=document.querySelector('.stay-copy .status-pill');if(status&&r.status){status.textContent='Room booking · '+r.status;if(r.status==='Available')status.classList.add('available')}}
 if(products&&Array.isArray(products)){const grid=document.querySelector('.product-catalog-grid');if(grid){grid.innerHTML=products.map(p=>{const photo=(p.photo||'products/nagli-ragi.jpg');const src=photo.startsWith('data:')?photo:photo;const wa=(p.whatsapp||'6206391340').replace(/\D/g,'');const msg=encodeURIComponent(`Hello The Dang Greenery, I want to enquire about ${p.name}. Please confirm availability, price and pack size.`);return `<article class="product-card"><div class="product-photo"><img src="${src}" alt="${String(p.name||'Product').replace(/[&<>"']/g,'')}"/><span class="product-category">${String(p.category||'DANGI PRODUCT').replace(/[&<>"']/g,'')}</span></div><div class="product-card-body"><h3>${String(p.name||'').replace(/[&<>"']/g,'')}</h3><p>${String(p.description||'').replace(/[&<>"']/g,'')} ${p.weight?`· ${String(p.weight).replace(/[&<>"']/g,'')}`:''} ${p.price?`· ${String(p.price).replace(/[&<>"']/g,'')}`:''}</p><a class="whatsapp-order" href="https://wa.me/${wa}?text=${msg}" target="_blank" rel="noopener"><span>☏</span><span>${p.stock==='Out of stock'?'Currently unavailable':'Order / enquire on WhatsApp'}</span><b>↗</b></a></div></article>`}).join('')}}
 const today=new Date().toISOString().slice(0,10),validOffers=Array.isArray(offers)?offers.filter(o=>o.active&&(!o.start||o.start<=today)&&(!o.end||o.end>=today)):[];if(validOffers.length){const section=document.createElement('section');section.className='section-pad';section.id='managedOffers';section.style.background='var(--cream)';section.innerHTML=`<div class="section-heading"><div><span class="section-label">SEASONAL SPECIALS</span><h2>Offers & <em>specials.</em></h2></div><p>Explore current offers from The Dang Greenery.</p></div><div class="product-catalog-grid">${validOffers.map(o=>`<article class="product-card"><div class="product-card-body"><span class="section-label">CURRENT OFFER</span><h3>${String(o.title||'Offer').replace(/[&<>"']/g,'')}</h3><p>${String(o.description||'').replace(/[&<>"']/g,'')} ${String(o.discount||'').replace(/[&<>"']/g,'')}</p>${o.end?`<small>Valid until ${String(o.end).replace(/[&<>"']/g,'')}</small>`:''}<p>${String(o.terms||'').replace(/[&<>"']/g,'')}</p></div></article>`).join('')}</div>`;const contactSection=document.querySelector('#contact');if(contactSection)contactSection.parentNode.insertBefore(section,contactSection)}
 if(contact.phone1){const links=document.querySelectorAll('#contact a[href^="tel:"]');if(links[0]){links[0].href='tel:+91'+contact.phone1.replace(/\D/g,'');links[0].textContent='+91 '+contact.phone1}if(links[1]){links[1].href='tel:+91'+(contact.phone2||contact.phone1).replace(/\D/g,'');links[1].textContent='+91 '+(contact.phone2||contact.phone1)}}if(contact.email){document.querySelectorAll('#contact a[href^="mailto:"]').forEach(a=>{a.href='mailto:'+contact.email;a.textContent=contact.email})}if(contact.whatsapp){document.querySelectorAll('a[href*="wa.me/"]').forEach(a=>{const url=new URL(a.href);if(url.hostname==='wa.me')a.href='https://wa.me/'+contact.whatsapp.replace(/\D/g,'')+(url.search||'')})}if(contact.maps){document.querySelectorAll('#contact a[href*="maps.app.goo.gl"]').forEach(a=>a.href=contact.maps)}if(contact.hours){document.querySelectorAll('#contact .contact-detail')[1]?.querySelectorAll('p')[0]?.replaceChildren(document.createTextNode(contact.hours))}if(contact.address){document.querySelector('#contact .contact-detail p')?.replaceChildren(document.createTextNode(contact.address))}
})();
