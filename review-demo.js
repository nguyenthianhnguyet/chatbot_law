'use strict';
(function(){
 const $=id=>document.getElementById(id),data=globalThis.LAW_COMMERCE_GUIDE;
 const mode=new URL(location.href).searchParams.get('type');
 if(!data||data.legal_verification!==false||data.guides.length!==54){$('status').textContent='Không thể nạp chỉ mục demo.';return;}
 const guides=data.guides,byId=new Map(guides.map(x=>[x.id,x])),articles=guides.filter(x=>!x.clause);
 const label=r=>'Điều '+r.article+(r.clause?', khoản '+r.clause:'')+(r.point?', điểm '+r.point:'');
 const fold=x=>String(x).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d');
 const create=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e;};
 if(mode==='precedent'){
  const ref=data.precedent_references[0],src=data.sources.find(x=>x.id===ref.source_id);
  $('precedentTab').setAttribute('aria-current','page');$('pageTitle').textContent='Rà soát chỉ mục án lệ';$('pageSubtitle').textContent='09/2016/AL · tham chiếu nghiên cứu';
  $('precedentPrompt').textContent=ref.prompt;$('court').href=src.url;
  $('official').href='https://anle.toaan.gov.vn/webcenter/portal/anle/chitietanle?dDocName=TAND014309';
  for(const id of ['a34','a37','a297-k3','a300','a301','a302','a306']){
   const item=byId.get(id);if(!item)continue;
   const li=create('li',''),a=create('a',label(item));a.href='./review-demo.html?id='+encodeURIComponent(id);li.append(a);$('related').append(li);
  }
  $('precedentWorkspace').hidden=false;$('status').textContent='Đã nạp hồ sơ tham chiếu mẫu · Chưa xác minh pháp lý';return;
 }
 $('lawTab').setAttribute('aria-current','page');
 let selected;
 function renderArticles(){
  const q=fold($('search').value),container=$('articles');container.replaceChildren();
  for(const a of articles.filter(x=>fold(label(x)+' '+x.label).includes(q))){
   const b=create('button','');b.className='article';b.type='button';b.setAttribute('aria-current',String(selected.article===a.article));b.append(create('strong',label(a)),document.createTextNode(a.label));b.addEventListener('click',()=>select(a.id));container.append(b);
  }
  if(!container.children.length)container.append(create('p','Không có kết quả trong chỉ mục.'));
 }
 function select(id){
  selected=byId.get(id)||articles[0];renderArticles();
  $('units').replaceChildren();
  for(const r of guides.filter(x=>x.article===selected.article)){
   const option=create('option',label(r));option.value=r.id;$('units').append(option);
  }
  $('units').value=selected.id;
  $('heading').textContent=label(selected)+' — '+selected.label;
  $('pages').textContent='Trang PDF '+selected.page;
  const src=data.sources.find(x=>x.id===selected.source_id);$('pdf').href=src.pdf+'#page='+selected.page;
  $('prompt').textContent=selected.prompt;
 }
 $('search').addEventListener('input',renderArticles);$('units').addEventListener('change',()=>select($('units').value));
 select(new URL(location.href).searchParams.get('id'));$('lawWorkspace').hidden=false;$('status').textContent='Đã nạp 54 vị trí mẫu · Chưa xác minh pháp lý';
})();
