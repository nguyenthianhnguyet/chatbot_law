/* One research domain. All edges below are search directions, not legal rules. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./lang'):root.LAW_LANG);if(typeof module==='object'&&module.exports)module.exports=api;else root.LAW_MESH=api;})(globalThis,function(lang){
'use strict';
const domain='commercial_contracts',label='Pháp luật hợp đồng thương mại';
const labels={sale_contract:'Giao kết hợp đồng mua bán',payment_obligation:'Nghĩa vụ thanh toán',payment_deadline:'Hạn thanh toán',delivery_documents:'Giao hàng và chứng từ',contract_breach:'Vi phạm hợp đồng',contract_damages:'Thiệt hại và chứng cứ',late_interest:'Tiền lãi chậm thanh toán'};
const documents=new Set(['36/2005/QH11','113/VBHN-VPQH']);
const articleTopics={'24':'sale_contract','34':'delivery_documents','35':'delivery_documents','37':'delivery_documents','39':'delivery_documents','50':'payment_obligation','51':'payment_obligation','55':'payment_deadline','297':'contract_breach','300':'contract_breach','301':'contract_breach','302':'contract_damages','303':'contract_damages','304':'contract_damages','305':'contract_damages','306':'late_interest'};
function route(raw,analysis={},reference={}){
 const f=lang.fold(raw),p=lang.patterns;
 const blank=status=>({status,domains:[],topics:[],paths:[],labels:[]});
 const family=/\b(?:ly hon|ly di|hon nhan|ket hon|nuoi con|cap duong|vo chong|tham nom con|tai san chung cua vo chong)\b/.test(f);
 if(reference.ambiguous)return blank('clarification_required');
 if(family||reference.document&&!documents.has(reference.document))return blank('out_of_scope');
 if(['general_conversation','system_help'].includes(analysis.intent))return blank('non_legal');
 const explicit=reference.article||reference.document||reference.clause||reference.point;
 const sale=p.sale.test(f)||/\b(?:hop dong thuong mai|hop dong cung cap hang hoa)\b/.test(f);
 const payment=p.payment.test(f)||/\b(?:thanh toan|tra tien)\b/.test(f)&&sale;
 const delivery=p.delivery.test(f);
 const interest=/\b(?:lai cham tra|lai cham thanh toan|tien lai|lai suat cham tra)\b/.test(f);
 const breach=/\b(?:vi pham hop dong|phat vi pham|phat hop dong|huy hop dong)\b/.test(f);
 const damage=/\b(?:boi thuong thiet hai|ton that|boi thuong do vi pham)\b/.test(f);
 const unrelated=/\b(?:thue thu nhap|thue nhap khau|hai quan|bao hiem xa hoi|hop dong lao dong|sa thai|hinh su|toi pham|dat dai|thanh lap cong ty|chung khoan|cho vay|vay ngan hang|ruou bia|thuoc la|ca cuoc|co bac)\b/.test(f);
 if(unrelated)return blank('out_of_scope');
 // Clause/point without its parent cannot be interpreted as an entire article.
 if((reference.clause&&!reference.article)||(reference.point&&!reference.clause))return blank('clarification_required');
 // No arbitrary article in an ambiguous or unrelated document.
 if(explicit&&!reference.document&&!sale&&!payment&&!breach&&!damage&&!interest&&!delivery)return blank('clarification_required');
 if(!explicit&&!sale&&!payment&&!delivery&&!interest&&!breach&&!damage)return blank('out_of_scope');
 let topics=[];
 if(reference.article){
  if(articleTopics[reference.article])topics.push(articleTopics[reference.article]);
 }else{
  if(payment||interest)topics.push('payment_obligation','payment_deadline','delivery_documents');
  if(interest)topics.unshift('late_interest');
  if(delivery&&!payment)topics.push('delivery_documents');
  if(breach)topics.unshift('contract_breach');
  if(damage)topics.unshift('contract_damages');
  if(!topics.length&&sale)topics.push('sale_contract');
 }
 topics=[...new Set(topics)].slice(0,6);
 return {status:'routed',domains:[domain],topics,paths:topics.map(t=>[domain,...(t==='sale_contract'?[]:['sale_contract']),t]),labels:[label],route_kind:'economic',international_context:p.trade.test(f),explicit_article:reference.article||null};
}
return {route,labels,domain,documents,articleTopics};
});
