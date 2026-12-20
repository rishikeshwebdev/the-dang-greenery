(() => {
  "use strict";
  const KEY = "dangGreeneryTestContentV1",
    PRODUCTS = "dangGreeneryProductsV1",
    OFFERS = "dangGreeneryOffersV1",
    FEEDBACK = "dangGreeneryFeedbackV1",
    CONTACT = "dangGreeneryContactV1";
  const $ = (id) => document.getElementById(id);
  let state = read(KEY, {}),
    products = [],
    offers = read(OFFERS, []),
    feedback = read(FEEDBACK, []),
    contact = read(CONTACT, {}),
    productPhoto = "",
    roomPhoto = state.roomPhoto || "";
  function read(k, fallback) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  }
  function save(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch (e) {
      alert(
        "Browser storage is full. Use a smaller image or delete unused images.",
      );
      return false;
    }
  }
  const menuDefs = [
    ["veg", "Veg Menu", "menus/veg-menu.jpg"],
    ["nonveg", "Non-Veg Menu", "menus/non-veg-menu.jpg"],
    ["cafe", "Dangi Cafe", "menus/dangi-cafe.jpg"],
  ];
  const galleryDefs = [
    ["g1", "Open Sitting", "images/OPEN SITTING.jpeg"],
    ["g2", "The Dang Greenery", "images/THE DANG GREENERY.jpeg"],
    ["g3", "Green Area", "images/AREA.jpeg"],
    ["g4", "Chill Area", "images/CHILL AREA.jpeg"],
    ["g5", "Indoor Sitting", "images/INDOOR SIT.jpeg"],
  ];
  function compress(file, cb) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 850,
          scale = Math.min(1, max / Math.max(img.width, img.height)),
          c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL("image/jpeg", 0.65));
      };
      img.onerror = () => alert("Could not read this image.");
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function esc(s = "") {
    return String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  }
  function status(id, msg) {
    $(id).textContent = msg;
  }
  function card(title, key, initial) {
    const box = document.createElement("div");
    box.className = "photo-slot";
    const h = document.createElement("h3");
    h.textContent = title;
    const img = document.createElement("img");
    img.alt = title + " preview";
    img.src = state[key] || initial;
    const label = document.createElement("label");
    label.className = "admin-field";
    label.textContent = "Replace photo";
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    label.append(input);
    input.addEventListener("change", () =>
      compress(input.files[0], (data) => {
        state[key] = data;
        img.src = data;
        if (save(KEY, state)) {
          status("galleryStatus", "Photo saved in this browser.");
          updateStats();
        }
      }),
    );
    const note = document.createElement("p");
    note.className = "admin-note";
    note.textContent = "Select a replacement photo for this slot.";
    const actions = document.createElement("div");
    actions.className = "admin-actions";
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "admin-btn secondary";
    reset.textContent = "Restore original";
    reset.onclick = () => {
      delete state[key];
      delete state["gallery_deleted_" + key.replace("gallery_", "")];
      save(KEY, state);
      img.src = initial;
      box.classList.remove("hidden");
    };
    actions.append(reset);
    if (key.startsWith("gallery_")) {
      const del = document.createElement("button");
      del.type = "button";
      del.className = "admin-btn secondary";
      del.textContent = "Remove from gallery";
      del.onclick = () => {
        state["gallery_deleted_" + key.replace("gallery_", "")] = true;
        save(KEY, state);
        box.classList.add("hidden");
      };
      actions.append(del);
    }
    box.append(h, img, label, note, actions);
    return box;
  }
  const menuSlugs = {veg: 'veg', nonveg: 'non-veg', cafe: 'dangi-cafe'};
  const menuSlots = new Map();
  menuDefs.forEach(([key, title, original]) => {
    const box = document.createElement('div');
    box.className = 'photo-slot';
    box.innerHTML = '<h3></h3><img><label class="admin-field">Replace photo<input type="file" accept="image/jpeg,image/png,image/webp"></label><p class="admin-note" role="status"></p><button type="button" class="admin-btn secondary">Restore original</button>';
    const img = box.querySelector('img'), input = box.querySelector('input'), note = box.querySelector('p'), reset = box.querySelector('button');
    box.querySelector('h3').textContent = title; img.alt = title; img.src = original;
    const slot = {img,input,note,reset,original}; menuSlots.set(key,slot);
    const enable = enabled => { input.disabled = reset.disabled = !enabled; };
    enable(false);
    async function change(file) {
      enable(false); note.textContent = 'Saving to Supabase...';
      
      try {
        let url = null;
        if (file) {
          const ext = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
          if (!ext || !file.size || file.size > 10485760) throw new Error('Choose a JPG, PNG or WEBP image up to 10 MB.');
          const path = menuSlugs[key] + '/' + crypto.randomUUID() + '.' + ext;
          const bucket = supabaseClient.storage.from('menu-images');
          const result = await bucket.upload(path,file,{contentType:file.type,upsert:false});
          if (result.error) throw result.error;
          url = bucket.getPublicUrl(path).data.publicUrl;
        }
        const {data,error} = await supabaseClient.from('menu_categories').update({image_url:url,updated_at:new Date().toISOString()}).eq('slug',menuSlugs[key]).select('image_url').single();
        if (error) throw error;
        img.src = data.image_url || original;
        note.textContent = 'Saved to Supabase. Refresh the customer website to see the change.';
      } catch (error) {
        // Keep uploaded files on uncertain database outcomes to avoid broken public links.
        note.textContent = 'Save failed or could not be confirmed: ' + (error.message || 'Check connection.');
      } finally { input.value = ''; enable(true); }
    }
    input.onchange = () => { if(input.files[0]) change(input.files[0]); };
    reset.onclick = () => { if(confirm('Restore the original website menu photo?')) change(null); };
    $('menuEditor').append(box);
  });
  async function loadCloudMenus() {
    try {
      const {data,error} = await supabaseClient.from('menu_categories').select('slug,image_url');
      if(error) throw error;
      for(const [key,slot] of menuSlots) {
        const row = data.find(r => r.slug === menuSlugs[key]);
        slot.img.src = row?.image_url || slot.original;
        slot.note.textContent = row ? 'Cloud menu ready.' : 'Database category missing.';
        slot.input.disabled = slot.reset.disabled = !row;
      }
    } catch(error) { for(const slot of menuSlots.values()) {slot.note.textContent = 'Could not load cloud menus. Refresh to retry.'; slot.input.disabled = slot.reset.disabled = true;} }
  }
  let galleryRows = [];
  const galleryOriginal = row => row.category === 'restaurant' && galleryDefs[row.sort_order-1]?.[1] === row.title ? galleryDefs[row.sort_order-1][2] : null;
  async function galleryUpload(file) {
    const ext = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file?.type];
    if (!ext || !file.size || file.size > 10485760) throw new Error('Choose JPG, PNG or WEBP up to 10 MB.');
    const path = crypto.randomUUID()+'.'+ext, bucket = supabaseClient.storage.from('gallery-images');
    const {error} = await bucket.upload(path,file,{contentType:file.type,upsert:false});
    if(error) throw error;
    return bucket.getPublicUrl(path).data.publicUrl;
  }
  function galleryBusy(busy) {
    document.querySelectorAll('#galleryEditor input,#galleryEditor button,#galleryAdd input,#galleryAdd button').forEach(el=>el.disabled=busy);
  }
  async function galleryAction(action) {
    galleryBusy(true); status('galleryStatus','Saving to Supabase...');
    try { await action(); await loadCloudGallery(); status('galleryStatus','Saved to Supabase.'); }
    catch(error) { status('galleryStatus','Gallery operation failed: '+error.message); galleryBusy(false); }
  }
  async function galleryUpdate(row, patch) {
    const {error}=await supabaseClient.from('gallery').update(patch).eq('id',row.id).select('id').single();
    if(error) throw error;
  }
  async function galleryDeleteExtra(row) {
    if (row.category !== 'extra' || galleryOriginal(row)) throw new Error('Original photos are protected.');
    const bucket = supabaseClient.storage.from('gallery-images');
    const prefix = bucket.getPublicUrl('gallery-placeholder').data.publicUrl.replace(/gallery-placeholder$/, '');
    const path = row.image_url?.startsWith(prefix) ? row.image_url.slice(prefix.length) : '';
    if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(path)) throw new Error('Unrecognized gallery storage path; no photo deleted.');
    const {data: refs,error: refError} = await supabaseClient.from('gallery').select('id').eq('image_url',row.image_url);
    if (refError) throw refError;
    if (!refs.some(r=>r.id===row.id)) throw new Error('Photo changed; refresh and retry.');
    const {error} = await supabaseClient.from('gallery').delete().eq('id',row.id).eq('category','extra').eq('image_url',row.image_url).select('id').single();
    if (error) throw error;
    if (refs.length === 1) {
      const {error: storageError} = await bucket.remove([path]);
      if (storageError) {
        await loadCloudGallery();
        throw new Error('Record deleted, but storage cleanup failed for '+path+': '+storageError.message);
      }
    }
  }
  async function loadCloudGallery() {
    galleryBusy(true);
    const {data,error}=await supabaseClient.from('gallery').select('*').order('sort_order').order('id');
    if(error){status('galleryStatus','Could not load gallery: '+error.message);throw error;}
    galleryRows=data;
    const editor=$('galleryEditor');editor.replaceChildren();
    for(const row of data){
      const original=galleryOriginal(row), box=document.createElement('div');box.className='photo-slot';
      const h=document.createElement('h3');h.textContent=row.title+(row.is_active?'':' (hidden)');
      const img=document.createElement('img');img.alt=row.title; if(row.image_url||original)img.src=row.image_url||original;else img.hidden=true;
      const caption=document.createElement('input');caption.value=row.description||row.title;caption.setAttribute('aria-label','Caption');
      const input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.setAttribute('aria-label','Replace photo');
      const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='admin-btn secondary';b.textContent=label;b.onclick=fn;return b;};
      input.onchange=()=>{const file=input.files[0];if(file)galleryAction(async()=>galleryUpdate(row,{image_url:await galleryUpload(file),is_active:true}));};
      box.append(h,img,input,caption,button('Save caption',()=>galleryAction(()=>galleryUpdate(row,{description:caption.value.trim()||row.title}))));
      if(original)box.append(button('Restore original',()=>galleryAction(()=>galleryUpdate(row,{image_url:new URL(original,location.href).href,is_active:true,description:null}))));
      box.append(button(row.is_active?'Hide photo':'Show photo',()=>galleryAction(()=>galleryUpdate(row,row.is_active?{is_active:false}:{is_active:true,image_url:row.image_url||(original?new URL(original,location.href).href:'')}))));
      if(row.category==='extra'){
        const del=button('Delete permanently',()=>{if(confirm('Permanently delete this extra gallery photo? This cannot be undone.'))galleryAction(()=>galleryDeleteExtra(row));});
        del.style.color='#b91c1c';box.append(del);
      }
      editor.append(box);
    }
    galleryBusy(false);updateStats();
  }
  galleryBusy(true);
  function loadProductDefaults() {
    return [
      {
        id: "p1",
        name: "Nagli / Ragi",
        category: "Millet & Flour",
        price: "On enquiry",
        weight: "",
        stock: "Enquire",
        whatsapp: "6206391340",
        description: "Traditional millet product",
        photo: "products/nagli-ragi.jpg",
      },
      {
        id: "p2",
        name: "Local Grains & Flour",
        category: "Local Pantry",
        price: "On enquiry",
        weight: "",
        stock: "Enquire",
        whatsapp: "6206391340",
        description: "Regional staples",
        photo: "products/local-grains.jpg",
      },
      {
        id: "p3",
        name: "Traditional Dangi Food",
        category: "Dangi Special",
        price: "On enquiry",
        weight: "",
        stock: "Enquire",
        whatsapp: "6206391340",
        description: "Traditional food products",
        photo: "products/traditional-food.jpg",
      },
      {
        id: "p4",
        name: "Dangi Handicrafts",
        category: "Art & Craft",
        price: "On enquiry",
        weight: "",
        stock: "Enquire",
        whatsapp: "6206391340",
        description: "Local art and handmade items",
        photo: "products/dangi-handicrafts.jpg",
      },
    ];
  }
  if (!Array.isArray(products)) products = loadProductDefaults();
  function updateStats() {
    const today = new Date().toISOString().slice(0, 10),
      activeOffers = offers.filter(
        (o) => o.active && (!o.end || o.end >= today),
      ).length;
    $("stats").innerHTML = [
      ["Menu categories", 3],
      ["Dangi products", products.length],
      [
        "Gallery photos",
        galleryRows.filter(row => row.is_active).length,
      ],
      ["Active offers", activeOffers],
      ["Feedback received", feedback.length],
      [
        "Unresolved complaints",
        feedback.filter((f) => f.type === "Complaint" && !f.resolved).length,
      ],
    ]
      .map(
        ([l, n]) =>
          `<div class="stat"><strong>${n}</strong><span>${l}</span></div>`,
      )
      .join("");
  }
  function renderProducts() {
    $("productList").innerHTML =
      products.map((p) => {
        const stockLabel = p.is_available ? "Available" : "Enquire";
        const priceLabel = p.price == null || p.price === "" ? "Price on enquiry" : p.price;
        const image = p.image_url || p.photo || "";
        return `<div class="admin-row">
          <div>
            <strong>${esc(p.name)}</strong>
            <p>${esc(p.category || "Uncategorized")} · ${esc(priceLabel)} · ${esc(stockLabel)}</p>
            <p>${esc(p.description || "")}</p>
            ${image ? `<img class="preview" src="${esc(image)}" alt="${esc(p.name)}">` : ""}
          </div>
          <div class="admin-actions">
            <button class="admin-btn secondary" data-edit-product="${esc(p.id)}">Edit</button>
            <button class="admin-btn secondary" data-delete-product="${esc(p.id)}">Delete</button>
          </div>
        </div>`;
      }).join("") || '<p class="admin-note">No products yet.</p>';
    updateStats();
  }

  async function loadProductsFromSupabase() {
    const { data, error } = await supabaseClient
      .from("dangi_products")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) {
      console.error("Products load error:", error);
      status("productStatus", "Could not load products from Supabase.");
      return false;
    }

    products = data || [];
    renderProducts();
    return true;
  }

  let productBusy = false, productPreviewUrl = '';
  function releaseProductPreview() {
    if (productPreviewUrl) URL.revokeObjectURL(productPreviewUrl);
    productPreviewUrl = '';
  }
  function clearProductForm() {
    releaseProductPreview();
    $("productForm").reset();
    $("productForm").elements.id.value = "";
    productPhoto = "";
    $("productPreview").removeAttribute('src');
  }
  function productLock(busy) {
    productBusy = busy;
    document.querySelectorAll('#productForm input,#productForm select,#productForm textarea,#productForm button,#productList button').forEach(el=>el.disabled=busy);
  }
  function productExtension(file) {
    const ext = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file?.type];
    if (!ext || !file.size || file.size > 10485760) throw new Error('Choose JPG, PNG or WEBP up to 10 MB.');
    return ext;
  }
  async function productUpload(file) {
    const path = crypto.randomUUID()+'.'+productExtension(file);
    const bucket = supabaseClient.storage.from('product-images');
    const {error} = await bucket.upload(path,file,{contentType:file.type,upsert:false});
    if(error) throw error;
    return bucket.getPublicUrl(path).data.publicUrl;
  }
  async function productCleanup(url) {
    if (!url) return;
    const bucket = supabaseClient.storage.from('product-images');
    const prefix = bucket.getPublicUrl('placeholder').data.publicUrl.replace(/placeholder$/, '');
    if (!url.startsWith(prefix)) return;
    const path = url.slice(prefix.length);
    if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(path)) return;
    const {data,error} = await supabaseClient.from('dangi_products').select('id').eq('image_url',url).limit(1);
    if(error) throw error;
    if(data.length) return;
    const result = await bucket.remove([path]);
    if(result.error) throw result.error;
  }
  $("productForm").elements.photo.addEventListener('change', e=>{
    releaseProductPreview();
    const file=e.target.files[0];
    try {
      if(file) { productExtension(file); productPreviewUrl=URL.createObjectURL(file); }
      $("productPreview").src=productPreviewUrl||productPhoto||'';
    } catch(error) { e.target.value=''; $("productPreview").src=productPhoto||''; status('productStatus',error.message); }
  });
  $("productForm").addEventListener('submit', async e=>{
    e.preventDefault(); if(productBusy) return;
    const form=e.currentTarget, f=new FormData(form), id=f.get('id');
    const existing=id?products.find(p=>p.id===id):null;
    const priceText=String(f.get('price')||'').trim();
    const file=form.elements.photo.files[0];
    const productData={name:String(f.get('name')||'').trim(),category:String(f.get('category')||'').trim(),description:String(f.get('description')||'').trim(),price:priceText&&!isNaN(Number(priceText))?Number(priceText):null,image_url:existing?.image_url||existing?.photo||null,is_available:f.get('stock')==='Available',sort_order:existing?.sort_order??products.length,weight:String(f.get('weight')||'').trim(),stock:String(f.get('stock')||''),whatsapp:String(f.get('whatsapp')||'').trim()};
    if(!productData.name || (id&&!existing)) {status('productStatus','Product missing or name required.');return;}
    productLock(true); status('productStatus','Saving product...');
    try {
      if(file) productData.image_url=await productUpload(file);
      const query=supabaseClient.from('dangi_products');
      const result=await (id?query.update(productData).eq('id',id):query.insert(productData)).select('id').single();
      if(result.error) throw result.error;
      let warning='';
      if(existing?.image_url!==productData.image_url) try {await productCleanup(existing?.image_url);} catch(error){warning=' Old photo cleanup failed: '+error.message;}
      clearProductForm();
      const loaded=await loadProductsFromSupabase();
      status('productStatus','Product saved.'+warning+(loaded?'':' Refresh to reload products.'));
    } catch(error) {status('productStatus','Save failed: '+error.message+' Refresh before retrying. An uploaded file may remain for cleanup.');}
    finally {productLock(false);}
  });
  $("productCancel").addEventListener('click',()=>setTimeout(clearProductForm,0));
  $("productList").addEventListener('click',async e=>{
    if(productBusy) return;
    const edit=e.target.dataset.editProduct, del=e.target.dataset.deleteProduct;
    if(edit) {
      const p=products.find(x=>x.id===edit); if(!p)return;
      clearProductForm(); const form=$("productForm");
      form.elements.id.value=p.id||''; form.elements.name.value=p.name||''; form.elements.category.value=p.category||''; form.elements.price.value=p.price??''; form.elements.weight.value=p.weight||''; form.elements.stock.value=p.stock|| (p.is_available?'Available':'Enquire'); form.elements.whatsapp.value=p.whatsapp||''; form.elements.description.value=p.description||'';
      productPhoto=p.image_url||p.photo||''; $("productPreview").src=productPhoto; form.scrollIntoView({behavior:'smooth'}); return;
    }
    if(del&&confirm('Delete this product?')) {
      const p=products.find(x=>x.id===del); if(!p)return;
      productLock(true);
      try {
        const {error}=await supabaseClient.from('dangi_products').delete().eq('id',del).select('id').single(); if(error)throw error;
        let warning=''; try {await productCleanup(p.image_url);} catch(error){warning=' Photo cleanup failed: '+error.message;}
        if($("productForm").elements.id.value===del)clearProductForm();
        const loaded=await loadProductsFromSupabase(); status('productStatus','Product deleted.'+warning+(loaded?'':' Refresh to reload products.'));
      } catch(error){status('productStatus','Delete failed: '+error.message);}
      finally {productLock(false);}
    }
  });

  async function loadOffersFromSupabase() {
    const { data, error } = await supabaseClient
      .from("offers")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Offers load error:", error);
      status("offerStatus", "Could not load offers from Supabase.");
      return;
    }

    offers = data || [];
    renderOffers();
  }

  function renderOffers() {
    $("offerList").innerHTML =
      offers
        .map(
          (o) =>
            `<div class="admin-row">
            <div>
              <strong>${esc(o.title)}</strong>
              <p>${esc(o.discount_text || "")} · ${esc(o.valid_from || "Any start")} to ${esc(o.valid_until || "No expiry")} · ${o.is_active ? "Active" : "Inactive"}</p>
              <p>${esc(o.description || "")}</p>
            </div>
            <div class="admin-actions">
              <button class="admin-btn secondary" data-edit-offer="${esc(o.id)}">Edit</button>
              <button class="admin-btn secondary" data-delete-offer="${esc(o.id)}">Delete</button>
            </div>
          </div>`,
        )
        .join("") || '<p class="admin-note">No offers added yet.</p>';

    updateStats();
  }

  $("offerForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const form = e.currentTarget;
    const f = new FormData(form);
    const id = f.get("id");

    const offerData = {
      title: f.get("title").trim(),
      description: f.get("description").trim(),
      discount_text: f.get("discount").trim(),
      valid_from: f.get("start") || null,
      valid_until: f.get("end") || null,
      is_active: f.get("active") === "true",
    };

    let result;

    if (id) {
      result = await supabaseClient
        .from("offers")
        .update(offerData)
        .eq("id", id);
    } else {
      result = await supabaseClient
        .from("offers")
        .insert(offerData);
    }

    if (result.error) {
      console.error("Offer save error:", result.error);
      status("offerStatus", "Could not save offer to Supabase.");
      return;
    }

    status("offerStatus", "Offer saved successfully to Supabase.");

    form.reset();
    form.elements.id.value = "";

    await loadOffersFromSupabase();
  });

  $("offerList").addEventListener("click", async (e) => {
    const edit = e.target.dataset.editOffer;
    const del = e.target.dataset.deleteOffer;

    if (edit) {
      const o = offers.find((x) => x.id === edit);

      if (!o) return;

      $("offerForm").elements.id.value = o.id;
      $("offerForm").elements.title.value = o.title || "";
      $("offerForm").elements.discount.value = o.discount_text || "";
      $("offerForm").elements.start.value = o.valid_from || "";
      $("offerForm").elements.end.value = o.valid_until || "";
      $("offerForm").elements.active.value = String(o.is_active);
      $("offerForm").elements.description.value = o.description || "";

      $("offerForm").scrollIntoView({ behavior: "smooth" });
    }

    if (del && confirm("Delete this offer?")) {
      const { error } = await supabaseClient
        .from("offers")
        .delete()
        .eq("id", del);

      if (error) {
        console.error("Offer delete error:", error);
        status("offerStatus", "Could not delete offer from Supabase.");
        return;
      }

      status("offerStatus", "Offer deleted successfully.");

      await loadOffersFromSupabase();
    }
  });

  async function renderFeedback() {
    const [fResult, cResult] = await Promise.all([
      supabaseClient.from("feedback").select("*").order("created_at", {ascending:false}),
      supabaseClient.from("complaints").select("*").order("created_at", {ascending:false})
    ]);
    if (fResult.error || cResult.error) {
      console.error("Submission load error", fResult.error, cResult.error);
      $("feedbackList").innerHTML = '<p class="admin-note">Unable to load submissions.</p>';
      return;
    }
    feedback = [...(fResult.data || []).map(f=>({...f, source:"feedback"})), ...(cResult.data || []).map(f=>({...f, type:"Complaint", source:"complaints"}))].map(f=>({...f,resolved:String(f.status).toLowerCase()==="resolved"})).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));

    $("feedbackList").innerHTML =
      feedback
        .map(
          (f) => `
          <div class="admin-row">
            <div>
              <strong>${esc(f.type || "Feedback")} · ${"★".repeat(Number(f.rating) || 0)}</strong>
              <p>
                ${esc(f.name || "Anonymous")}
                ${f.phone ? " · " + esc(f.phone) : ""}
                · ${esc(f.created_at ? new Date(f.created_at).toLocaleString() : "")}
              </p>
              <p>${esc(f.message || "")}</p>
              <p>Status: <strong>${esc(f.status || "Received")}</strong></p>
            </div>

            <div class="admin-actions">
              <button
                class="admin-btn secondary"
                data-resolve="${esc(f.id)}"
              >
                ${f.resolved ? "Mark unresolved" : "Mark resolved"}
              </button>

              <button
                class="admin-btn secondary"
                data-delete-feedback="${esc(f.id)}"
              >
                Delete
              </button>
            </div>
          </div>
        `,
        )
        .join("") ||
      '<p class="admin-note">No feedback submitted yet.</p>';

    updateStats();
  }

  $("feedbackList").addEventListener("click", async (e) => {
    const id = e.target.dataset.resolve;
    const del = e.target.dataset.deleteFeedback;

    if (id) {
      const item = feedback.find((f) => f.id === id);
      if (!item) return;

      const newStatus =
        item.resolved ? "new" : "resolved";

      const { error } = await supabaseClient
        .from(item.source)
        .update({ status: newStatus })
        .eq("id", id);

      if (error) {
        console.error("Feedback status update error:", error);
        alert("Could not update feedback status.");
        return;
      }

      await renderFeedback();
    }

    if (del && confirm("Delete this submission?")) {
      const item = feedback.find(f=>f.id===del);
      if (!item) return;
      const { error } = await supabaseClient
        .from(item.source)
        .delete()
        .eq("id", del);

      if (error) {
        console.error("Feedback delete error:", error);
        alert("Could not delete feedback.");
        return;
      }

      await renderFeedback();
    }
  });

  function formatTimeForDisplay(time) {
    if (!time) return "";

    const [hour, minute] = time.split(":").map(Number);
    const date = new Date();
    date.setHours(hour, minute, 0, 0);

    return date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  function parseTime(value) {
    if (!value) return null;

    const v = value.trim();

    // 24-hour format: 08:30 or 23:29
    const match24 = v.match(/^(\d{1,2}):(\d{2})$/);
    if (match24) {
      const hour = Number(match24[1]);
      const minute = Number(match24[2]);

      if (hour > 23 || minute > 59) return null;

      return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
    }

    // 12-hour format: 8:30 AM or 11:30 PM
    const match12 = v.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (match12) {
      let hour = Number(match12[1]);
      const minute = Number(match12[2]);
      const period = match12[3].toUpperCase();

      if (hour < 1 || hour > 12 || minute > 59) return null;

      if (period === "AM" && hour === 12) hour = 0;
      if (period === "PM" && hour !== 12) hour += 12;

      return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
    }

    return null;
  }

  async function loadContactFromSupabase() {
    const { data, error } = await supabaseClient
      .from("contact_details")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Contact load error:", error);
      status("contactStatus", "Unable to load contact details.");
      return;
    }

    if (data) {
      contact = {
        id: data.id,
        phone1: data.phone || "",
        phone2: data.phone2 || "",
        whatsapp: data.whatsapp || "",
        email: data.email || "",
        hours:
          data.opening_time && data.closing_time
            ? `${formatTimeForDisplay(data.opening_time)} – ${formatTimeForDisplay(data.closing_time)}`
            : "",
        maps: data.maps_url || "",
        address: data.address || "",
      };
    } else {
      contact = {
        phone1: "7859963384",
        phone2: "9313338018",
        whatsapp: "9313338018",
        email: "tdgreenery2026@gmail.com",
        hours: "8:30 AM – 11:30 PM",
        maps: "https://maps.app.goo.gl/gaQGeQ54aASLp7W98",
        address:
          "Bheskatri Road, Opp. Forest Training Centre, Dungarda, Waghai, The Dang, Gujarat – 394730",
      };
    }

    Object.entries(contact).forEach(([k, v]) => {
      if ($("contactForm") && $("contactForm").elements[k]) {
        $("contactForm").elements[k].value = v || "";
      }
    });
  }


  $("contactForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = Object.fromEntries(
      new FormData(e.currentTarget).entries()
    );

    const hours = formData.hours || "";
    const parts = hours.split(/\s*[-–—]\s*/).map((x) => x.trim());
    const opening = parseTime(parts[0]), closing = parseTime(parts[1]);
    if (parts.length !== 2 || !opening || !closing) {
      status("contactStatus", "Enter both times, e.g. 9:00 AM – 11:30 PM.");
      return;
    }

    const payload = {
      business_name: "The Dang Greenery Cafe & Restaurant",
      address: formData.address || "",
      phone: formData.phone1 || "",
      phone2: formData.phone2 || "",
      whatsapp: formData.whatsapp || "",
      email: formData.email || "",
      opening_time: opening,
      closing_time: closing,
      updated_at: new Date().toISOString(),
      maps_url: formData.maps || "",
    };

    let query;

    if (contact.id) {
      query = await supabaseClient
        .from("contact_details")
        .update(payload)
        .eq("id", contact.id)
        .select("id").single();
    } else {
      query = await supabaseClient
        .from("contact_details")
        .insert([payload])
        .select()
        .single();
    }

    if (query.error) {
      console.error("Contact save error:", query.error);
      status("contactStatus", "Unable to save contact details.");
      return;
    }

    if (query.data) {
      contact.id = query.data.id;
    }

    contact = {
      ...contact,
      ...formData,
    };

    status("contactStatus", "Contact details saved successfully.");
  });
  const roomForm = $("roomForm");
  let editingRoom = null, roomBusy = false;
  function resetRoom(){editingRoom=null;roomForm.reset();$("roomPreview").hidden=true;$("roomPreview").removeAttribute('src');}
  async function cleanupRoomPhoto(url){
    if(!url)return;
    const bucket=supabaseClient.storage.from('room-images');
    const prefix=bucket.getPublicUrl('placeholder').data.publicUrl.replace(/placeholder$/,'');
    if(!url.startsWith(prefix))return;
    const path=url.slice(prefix.length);
    if(!/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(path))return;
    const {data,error}=await supabaseClient.from('rooms').select('id').eq('image_url',url).limit(1);
    if(error)throw error;if(data.length)return;
    const {error:removeError}=await bucket.remove([path]);if(removeError)throw removeError;
  }
  $("roomNew").onclick=resetRoom;
  function roomNode(tag,text,parent){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;}
  function roomButton(parent,label,fn){const b=roomNode('button',label,parent);b.type='button';b.className='admin-btn secondary';b.onclick=()=>roomAction(fn);return b;}
  async function roomAction(fn){if(roomBusy)return;roomBusy=true;try{await fn();await loadRooms();$('roomStatus').classList.remove('room-error');status('roomStatus','Saved successfully.');}catch(e){$('roomStatus').classList.add('room-error');status('roomStatus',e.message||'Room operation failed.');}finally{roomBusy=false;}}
  async function loadRooms(){
    const [r,b]=await Promise.all([supabaseClient.from('rooms').select('*').order('sort_order'),supabaseClient.from('room_bookings').select('*').order('created_at',{ascending:false})]);
    if(r.error)throw r.error;if(b.error)throw b.error;
    const list=$('roomList');list.replaceChildren();const names=new Map(r.data.map(x=>[x.id,x.name]));
    for(const x of r.data){const row=roomNode('div','',list);row.className='photo-slot';roomNode('h3',x.name,row);roomNode('p',`${x.is_available?'Available':'Unavailable'} · ${x.price_per_night==null?'Price on enquiry':'₹'+x.price_per_night} · Capacity ${x.capacity??'Not set'}`,row);
      roomButton(row,'Edit',async()=>{editingRoom=x;const f=roomForm.elements;f.name.value=x.name;f.price.value=x.price_per_night??'';f.capacity.value=x.capacity??2;f.status.value=String(x.is_available);f.details.value=x.description??'';f.photo.value='';$('roomPreview').hidden=!x.image_url;if(x.image_url)$('roomPreview').src=x.image_url;roomForm.scrollIntoView();});
      roomButton(row,'Delete',async()=>{if(!confirm('Delete this room? Existing booking history should be retained.'))return;if(b.data.some(y=>y.room_id===x.id))throw new Error('Room has booking history. Set it unavailable instead.');const {error}=await supabaseClient.from('rooms').delete().eq('id',x.id).select('id').single();if(error)throw error;resetRoom();try{await cleanupRoomPhoto(x.image_url);}catch(e){await loadRooms();throw new Error('Room deleted; photo cleanup failed: '+e.message);}});}
    const bookings=$('bookingList');bookings.replaceChildren();if(!b.data.length)roomNode('p','No booking requests yet.',bookings);
    for(const x of b.data){const row=roomNode('div','',bookings);row.className='photo-slot';roomNode('h3',x.guest_name+' · '+x.status,row);roomNode('p',`${names.get(x.room_id)||'Room unavailable'} | ${x.check_in} to ${x.check_out} | ${x.guests} guests`,row);roomNode('p',[x.guest_phone,x.guest_email,x.message].filter(Boolean).join(' · '),row);
      for(const [label,value] of [['Confirm','confirmed'],['Reject','rejected'],['Cancel','cancelled']])roomButton(row,label,async()=>{if(!confirm(label+' booking?'))return;if(value==='confirmed'&&b.data.some(y=>y.id!==x.id&&y.room_id===x.room_id&&y.status==='confirmed'&&y.check_in<x.check_out&&y.check_out>x.check_in))throw new Error('Overlapping confirmed booking.');const {error}=await supabaseClient.from('room_bookings').update({status:value,updated_at:new Date().toISOString()}).eq('id',x.id);if(error?.code==='23P01')throw new Error('Overlapping confirmed booking.');if(error)throw error;});
      const deleteBooking = roomButton(row,'Delete',async()=>{
        if(!confirm('Permanently delete this booking? This cannot be undone.'))return;
        const {data,error}=await supabaseClient.from('room_bookings').delete().eq('id',x.id).select('id');
        if(error)throw error;
        if(!data?.length)throw new Error('Booking could not be deleted. Check admin permissions.');
      });
      deleteBooking.style.color='#b91c1c';
    }
  }
  roomForm.addEventListener('submit',e=>{e.preventDefault();roomAction(async()=>{const f=new FormData(roomForm),file=f.get('photo');const oldUrl=editingRoom?.image_url||null;let url=oldUrl;if(!String(f.get('name')||'').trim())throw new Error('Enter room name.');
    if(file?.size){if(file.size>10485760||!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Use JPEG, PNG or WebP up to 10 MB.');const path=crypto.randomUUID()+'.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type]);const bucket=supabaseClient.storage.from('room-images');const {error}=await bucket.upload(path,file);if(error)throw error;url=bucket.getPublicUrl(path).data.publicUrl;}
    const payload={name:f.get('name').trim(),description:f.get('details').trim(),price_per_night:f.get('price')===''?null:Number(f.get('price')),capacity:Number(f.get('capacity')),is_available:f.get('status')==='true',image_url:url,updated_at:new Date().toISOString()};if(!payload.name)throw new Error('Enter room name.');const query=supabaseClient.from('rooms');const {error}=await(editingRoom?query.update(payload).eq('id',editingRoom.id):query.insert(payload)).select('id').single();if(error){if(url!==oldUrl)try{await cleanupRoomPhoto(url);}catch(cleanupError){console.warn('Room upload cleanup failed',cleanupError);}throw error;}resetRoom();if(oldUrl!==url)try{await cleanupRoomPhoto(oldUrl);}catch(e){await loadRooms();throw new Error('Room saved; old photo cleanup failed: '+e.message);}});});
  $("galleryAdd").addEventListener("submit", e=>{
    e.preventDefault();const form=e.currentTarget,file=form.elements.photo.files[0],caption=form.elements.caption.value.trim();
    if(!caption)return;
    galleryAction(async()=>{const url=await galleryUpload(file);const {error}=await supabaseClient.from('gallery').insert({title:caption,description:caption,category:'extra',image_url:url,is_active:true,sort_order:Math.max(5,...galleryRows.map(r=>r.sort_order||0))+1});if(error)throw error;form.reset();});
  });
  async function showAdminPanel() {
    $("loginCard").classList.add("hidden");
    $("panel").classList.remove("hidden");
    $("logout").classList.remove("hidden");
    $("loginError").textContent = "";
    await Promise.all([loadCloudMenus(), loadCloudGallery().catch(()=>{}), loadProductsFromSupabase(), loadOffersFromSupabase(), renderFeedback(), loadContactFromSupabase(), loadRooms().catch(e=>status("roomStatus",e.message))]);
  }

  async function verifyAdminSession() {
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) return false;

    const { data: isAdmin, error } = await supabaseClient.rpc("is_admin");
    if (error || !isAdmin) {
      await supabaseClient.auth.signOut();
      return false;
    }

    await showAdminPanel();
    return true;
  }

  $("login").addEventListener("click", async () => {
    const email = $("adminEmail").value.trim();
    const password = $("password").value;

    if (!email || !password) {
      $("loginError").textContent = "Enter your admin email and password.";
      return;
    }

    $("loginError").textContent = "Signing in...";

    const { error } = await supabaseClient.auth.signInWithPassword({
      email,
      password,
    });

    $("password").value = "";
    if (error) {
      $("loginError").textContent = "Sign-in failed. Check your credentials and connection.";
      return;
    }

    const { data: isAdmin, error: adminError } =
      await supabaseClient.rpc("is_admin");

    if (adminError || !isAdmin) {
      await supabaseClient.auth.signOut();
      $("loginError").textContent = "You are not authorized as an admin.";
      return;
    }

    await showAdminPanel();
  });

  $("password").addEventListener("keydown", (e) => {
    if (e.key === "Enter") $("login").click();
  });
  $("forgot").addEventListener(
    "click",
    () =>
    ($("forgotNote").textContent =
      "Use Supabase Auth password reset for the admin account."),
  );
  $("logout").addEventListener("click", async () => {
    await supabaseClient.auth.signOut();
    location.reload();
  });
  $("clearAll").addEventListener("click", () => {
    if (
      confirm(
        "Remove all DANG local changes including products, offers, feedback and contact settings?",
      )
    ) {
      [KEY, PRODUCTS, OFFERS, FEEDBACK, CONTACT].forEach((k) =>
        localStorage.removeItem(k),
      );
      sessionStorage.removeItem("dangAdminOpen");
      location.reload();
    }
  });
  renderProducts();
  renderOffers();
  updateStats();
  verifyAdminSession().catch(() => { $("loginError").textContent = "Unable to verify session. Please sign in again."; });
})();
