const cfg = window.SITE_CONFIG || {};
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
$$("[data-brand]").forEach(el => el.textContent = cfg.brand || "NĀRA TABLE");
$("#year").textContent = new Date().getFullYear();
$("#footerEmail").textContent = cfg.email || "Contact details to be updated";
$("#footerLocation").textContent = cfg.location || "India";

let products = [], activeFilter = "All", cart = JSON.parse(localStorage.getItem("vana-table-bag") || localStorage.getItem("nara-bag") || "[]"), currentProduct = null, customer = null;
const money = n => n == null ? "Price on request" : new Intl.NumberFormat("en-IN",{style:"currency",currency:cfg.currency||"INR",maximumFractionDigits:0}).format(n);
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300)}
function persistCart(){localStorage.setItem("vana-table-bag",JSON.stringify(cart));renderCart()}
function productImage(p){return p.image || "/assets/hero-tableware.png"}

function renderProducts(){
 let list=products.filter(p=>p.active!==false && (activeFilter==="All"||p.category===activeFilter));
 if($("#sortProducts").value==="az")list.sort((a,b)=>a.name.localeCompare(b.name));
 else list.sort((a,b)=>Number(b.featured)-Number(a.featured));
 $("#productGrid").innerHTML=list.length?list.map(p=>`<article class="product-card">
  <div class="product-visual" data-view="${p.id}"><img loading="lazy" src="${productImage(p)}" alt="${esc(p.name)}"><span class="product-chip">${esc(p.category)}</span><button class="product-view" aria-label="View ${esc(p.name)}" data-view="${p.id}">↗</button></div>
  <div class="product-info"><div><h3>${esc(p.name)}</h3><p>${esc(p.material||"Details on enquiry")} · ${esc(p.pack||"Ask for pack details")}</p></div><button class="add-button" data-add="${p.id}" aria-label="Add ${esc(p.name)} to enquiry bag">+</button></div>
 </article>`).join(""):`<div class="loading">No products in this collection yet.</div>`;
 $$("[data-add]").forEach(b=>b.addEventListener("click",()=>addToCart(b.dataset.add)));
 $$("[data-view]").forEach(b=>b.addEventListener("click",()=>openProduct(b.dataset.view)));
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function loadProducts(){try{const r=await fetch("/api/products");products=await r.json();renderProducts()}catch{$("#productGrid").innerHTML='<div class="loading">The collection could not load. Please refresh in a moment.</div>'}}
$("#filters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;activeFilter=b.dataset.filter;$$(".filter").forEach(x=>x.classList.toggle("active",x===b));renderProducts()});
$("#sortProducts").addEventListener("change",renderProducts);
function addToCart(id){const p=products.find(x=>x.id===id);if(!p)return;const found=cart.find(x=>x.id===id);if(found)found.quantity=Math.min(999,found.quantity+1);else cart.push({id,name:p.name,quantity:1});persistCart();toast("Added to your enquiry bag")}
function renderCart(){
 $("#cartCount").textContent=cart.reduce((n,x)=>n+x.quantity,0);
 $("#cartItems").innerHTML=cart.length?cart.map(x=>`<div class="cart-row"><div><b>${esc(x.name)}</b><small>Price and pack details confirmed on enquiry</small></div><div class="qty-control"><button data-qty="${x.id}" data-delta="-1">−</button><span>${x.quantity}</span><button data-qty="${x.id}" data-delta="1">+</button><button data-remove="${x.id}" aria-label="Remove">×</button></div></div>`).join(""):'<p class="empty-cart">Your bag is waiting for something thoughtful.</p>';
 $$("[data-qty]").forEach(b=>b.onclick=()=>{const x=cart.find(i=>i.id===b.dataset.qty);if(x)x.quantity=Math.max(1,Math.min(999,x.quantity+Number(b.dataset.delta)));persistCart()});
 $$("[data-remove]").forEach(b=>b.onclick=()=>{cart=cart.filter(x=>x.id!==b.dataset.remove);persistCart()});
}
function openCart(){$("#cartOverlay").classList.add("show");$("#cartDrawer").classList.add("open")}
function closeCart(){$("#cartOverlay").classList.remove("show");$("#cartDrawer").classList.remove("open")}
$("#cartOpen").onclick=openCart;$("#cartClose").onclick=closeCart;$("#cartOverlay").onclick=closeCart;
function openProduct(id){const p=products.find(x=>x.id===id);if(!p)return;currentProduct=p;$("#modalImage").src=productImage(p);$("#modalImage").alt=p.name;$("#modalCategory").textContent=p.category.toUpperCase();$("#modalName").textContent=p.name;$("#modalDescription").textContent=p.description;$("#modalMaterial").textContent=p.material||"Confirm with supplier";$("#modalPack").textContent=p.pack||"Confirm on enquiry";$("#productModal").classList.add("show")}
$("#modalClose").onclick=()=>$("#productModal").classList.remove("show");
$("#productModal").addEventListener("click",e=>{if(e.target.id==="productModal")$("#productModal").classList.remove("show")});
$("#modalAdd").onclick=()=>{if(currentProduct)addToCart(currentProduct.id);$("#productModal").classList.remove("show")};
function openSearch(){$("#searchModal").classList.add("show");$("#searchInput").focus()}
$("#searchOpen").onclick=openSearch;$("#searchClose").onclick=()=>$("#searchModal").classList.remove("show");
$("#searchModal").addEventListener("click",e=>{if(e.target.id==="searchModal")$("#searchModal").classList.remove("show")});
$("#searchInput").addEventListener("input",e=>{const q=e.target.value.toLowerCase().trim();const found=products.filter(p=>(p.name+" "+p.category+" "+p.material).toLowerCase().includes(q));$("#searchResults").innerHTML=q?found.map(p=>`<button class="search-result" data-search-product="${p.id}">${esc(p.name)} <small>— ${esc(p.category)}</small></button>`).join(""):'<p class="form-privacy">Search plates, bowls, trays or materials.</p>';$$("[data-search-product]").forEach(b=>b.onclick=()=>{$("#searchModal").classList.remove("show");openProduct(b.dataset.searchProduct)})});
$("#cartEnquire").onclick=()=>{if(!cart.length){toast("Add a product to your bag first");return}closeCart();$("#enquiryForm [name=type]").value="Bulk / wholesale enquiry";$("#enquiryForm [name=message]").value="I’d like to enquire about:\n"+cart.map(x=>`${x.name} — quantity ${x.quantity}`).join("\n")+"\nPlease share availability, pack sizes and pricing.";$("#contact").scrollIntoView({behavior:"smooth"});$("#enquiryForm [name=name]").focus({preventScroll:true})};
$("#mobileMenu").onclick=()=>$("#nav").classList.toggle("open");
$("#nav").querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>$("#nav").classList.remove("open")));
$("#enquiryForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,button=form.querySelector("button[type=submit]"),status=$("#formStatus");
 button.disabled=true;button.textContent="Sending…";status.textContent="";
 const payload=Object.fromEntries(new FormData(form).entries());
 payload.items=cart.map(x=>({id:x.id,name:x.name,quantity:x.quantity}));
 try{const r=await fetch("/api/enquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const out=await r.json();if(!r.ok)throw new Error(out.error||"Could not send enquiry");status.textContent=`Thank you. Your enquiry reference is ${out.id}. We’ll follow up using the details you provided.`;form.reset();cart=[];persistCart();
   if(cfg.whatsapp){const text=`Hello ${cfg.brand||"team"}, I submitted enquiry ${out.id}. Please help me with product details.`;const a=document.createElement("a");a.href=`https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(text)}`;a.target="_blank";a.rel="noopener";a.textContent=" Continue on WhatsApp ↗";a.className="underlink";status.appendChild(a)}
 }catch(err){status.textContent=err.message||"Something went wrong. Please try again."}
 finally{button.disabled=false;button.innerHTML='Send enquiry <span>↗</span>'}
});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeCart();$("#productModal").classList.remove("show");$("#searchModal").classList.remove("show")}});

// Optional customer accounts + order requests. Guests can order without creating an account.
const accountButton = document.createElement("button");
accountButton.className = "account-trigger";
accountButton.id = "accountOpen";
accountButton.textContent = "Account";
$("#cartOpen").before(accountButton);

function ensureCommerceModals(){
 if($("#customerModal")) return;
 document.body.insertAdjacentHTML("beforeend", `
 <div class="commerce-backdrop" id="customerModal" aria-hidden="true"><section class="commerce-panel"><button class="commerce-close" data-close-commerce>×</button><div class="eyebrow">YOUR VANA TABLE ACCOUNT</div><h2 id="customerModalTitle">Welcome back.</h2><p class="commerce-lead" id="customerModalLead">Sign in to see your order history, or continue as a guest at checkout.</p>
 <div id="customerAuthView"><div class="commerce-tabs"><button class="active" data-auth-mode="login">Sign in</button><button data-auth-mode="register">Create account</button></div>
 <form id="customerAuthForm" class="commerce-form"><label id="customerNameWrap" hidden>Your name<input name="name" maxlength="100" autocomplete="name"></label><label>Email address<input name="email" type="email" required autocomplete="email"></label><label id="customerPhoneWrap" hidden>Phone number<input name="phone" maxlength="40" autocomplete="tel"></label><label>Password<input name="password" type="password" minlength="8" maxlength="128" required autocomplete="current-password"></label><button class="button button-dark" type="submit" id="customerAuthSubmit">Sign in</button><p class="commerce-status" id="customerAuthStatus"></p></form></div>
 <div id="customerAccountView" hidden><p id="customerWelcome"></p><div id="customerOrders" class="customer-orders"></div><button class="button button-outline" id="customerLogout">Sign out</button></div>
 <p class="commerce-footnote">Account creation is optional. You can place an order request as a guest.</p></section></div>
 <div class="commerce-backdrop" id="checkoutModal" aria-hidden="true"><section class="commerce-panel checkout-panel"><button class="commerce-close" data-close-commerce>×</button><div class="eyebrow">ORDER REQUEST</div><h2>Let’s get it to your table.</h2><p class="commerce-lead">Send your selection and delivery details. We’ll confirm stock, final pricing and payment options with you.</p>
 <div id="checkoutSummary" class="checkout-summary"></div>
 <form id="checkoutForm" class="commerce-form"><div class="commerce-form-grid"><label>Your name *<input name="name" required maxlength="100" autocomplete="name"></label><label>Phone number *<input name="phone" required maxlength="40" autocomplete="tel"></label><label>Email address<input name="email" type="email" maxlength="160" autocomplete="email"></label><label>Company<input name="company" maxlength="160"></label></div><label>Delivery address *<textarea name="address" rows="3" required maxlength="500" autocomplete="street-address"></textarea></label><label>Order notes<textarea name="notes" rows="2" maxlength="1200" placeholder="Preferred delivery date, GST details or any other instructions"></textarea></label><button class="button button-dark" type="submit">Submit order request <span>↗</span></button><p class="commerce-status" id="checkoutStatus"></p><p class="commerce-footnote">No online payment is taken on this website yet. This submits an order request, not a paid or confirmed order.</p></form></section></div>`);
 $$("[data-close-commerce]").forEach(b=>b.onclick=closeCommerceModals);
 ["customerModal","checkoutModal"].forEach(id=>$("#"+id).addEventListener("click",e=>{if(e.target.id===id)closeCommerceModals()}));
 $$("[data-auth-mode]").forEach(b=>b.onclick=()=>setAuthMode(b.dataset.authMode));
 $("#customerAuthForm").onsubmit=submitCustomerAuth;
 $("#customerLogout").onclick=logoutCustomer;
 $("#checkoutForm").onsubmit=submitOrder;
}
function closeCommerceModals(){["customerModal","checkoutModal"].forEach(id=>$("#"+id).classList.remove("show"))}
function openCustomerModal(){ensureCommerceModals();$("#customerModal").classList.add("show");if(customer)showCustomerAccount();else setAuthMode("login")}
function setAuthMode(mode){
 $("#customerModalTitle").textContent=mode==="register"?"Create your account.":"Welcome back.";
 $("#customerModalLead").textContent=mode==="register"?"Save your details and keep track of your orders.":"Sign in to see your order history, or continue as a guest at checkout.";
 $("#customerNameWrap").hidden=mode!=="register";$("#customerPhoneWrap").hidden=mode!=="register";
 $("#customerAuthForm").dataset.mode=mode;$("#customerAuthSubmit").textContent=mode==="register"?"Create account":"Sign in";
 $("#customerAuthStatus").textContent="";$$("[data-auth-mode]").forEach(b=>b.classList.toggle("active",b.dataset.authMode===mode));
}
async function customerApi(url,options={}){const r=await fetch(url,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})}});const d=await r.json();if(!r.ok)throw new Error(d.error||"Please try again.");return d}
async function submitCustomerAuth(e){
 e.preventDefault();const form=e.currentTarget,mode=form.dataset.mode,button=$("#customerAuthSubmit"),payload=Object.fromEntries(new FormData(form).entries());button.disabled=true;$("#customerAuthStatus").textContent="";
 try{const d=await customerApi("/api/customer/"+(mode==="register"?"register":"login"),{method:"POST",body:JSON.stringify(payload)});customer=d.customer;showCustomerAccount();accountButton.textContent="Hi, "+customer.name.split(" ")[0]}
 catch(err){$("#customerAuthStatus").textContent=err.message}
 finally{button.disabled=false}
}
async function loadCustomerOrders(){
 $("#customerOrders").textContent="Loading your orders…";
 try{const rows=await customerApi("/api/customer/orders");$("#customerOrders").innerHTML=rows.length?rows.map(o=>`<article class="customer-order"><b>${esc(o.id)}</b><span>${esc(o.status)}</span><small>${new Date(o.createdAt).toLocaleDateString()} · ${o.items.map(i=>esc(i.name)+" × "+i.quantity).join(", ")}</small></article>`).join(""):'<p class="commerce-footnote">No orders yet. Your order requests will appear here.</p>'}
 catch(err){$("#customerOrders").textContent=err.message}
}
function showCustomerAccount(){
 $("#customerAuthView").hidden=true;$("#customerAccountView").hidden=false;$("#customerModalTitle").textContent="Your account.";$("#customerModalLead").textContent="Your details and recent order requests.";
 $("#customerWelcome").textContent=`Signed in as ${customer.name} · ${customer.email}`;loadCustomerOrders();
}
async function logoutCustomer(){try{await customerApi("/api/customer/logout",{method:"POST"});customer=null;accountButton.textContent="Account";$("#customerAccountView").hidden=true;$("#customerAuthView").hidden=false;setAuthMode("login");toast("You have signed out")}catch(e){toast(e.message)}}
async function restoreCustomer(){try{const d=await customerApi("/api/customer/session");customer=d.customer;accountButton.textContent="Hi, "+customer.name.split(" ")[0]}catch{}}
function openCheckout(){
 if(!cart.length){toast("Add a product to your bag first");return}
 ensureCommerceModals();closeCart();
 $("#checkoutSummary").innerHTML=cart.map(i=>`<div><span>${esc(i.name)} × ${i.quantity}</span><b>Price confirmed after enquiry</b></div>`).join("");
 const form=$("#checkoutForm");form.reset();
 if(customer){form.elements.name.value=customer.name;form.elements.email.value=customer.email;form.elements.phone.value=customer.phone||""}
 $("#checkoutStatus").textContent="";$("#checkoutModal").classList.add("show");
}
async function submitOrder(e){
 e.preventDefault();if(!cart.length){$("#checkoutStatus").textContent="Your bag is empty.";return}
 const form=e.currentTarget,button=form.querySelector("button[type=submit]"),payload=Object.fromEntries(new FormData(form).entries());
 payload.items=cart.map(i=>({id:i.id,quantity:i.quantity}));button.disabled=true;button.textContent="Submitting…";
 try{const d=await customerApi("/api/orders",{method:"POST",body:JSON.stringify(payload)});
 $("#checkoutStatus").textContent=`Order request ${d.id} received. Our team will contact you to confirm availability, final pricing and payment.`;
 cart=[];persistCart();form.reset();if(customer){form.elements.name.value=customer.name;form.elements.email.value=customer.email;form.elements.phone.value=customer.phone||""}
 toast("Order request received");
 }catch(err){$("#checkoutStatus").textContent=err.message}
 finally{button.disabled=false;button.innerHTML='Submit order request <span>↗</span>'}
}
accountButton.addEventListener("click",openCustomerModal);
ensureCommerceModals();
$("#cartCheckout").addEventListener("click",openCheckout);
restoreCustomer();

renderCart();loadProducts();