'use strict';
const {parse,digits,money,compute}=window.YoGanoCalc;
const $=id=>document.getElementById(id);
const charge=$('charge'),dialog=$('editor'),sheet=$('item-form'),nameInput=$('name'),amount=$('amount');
const key='yo-gano.v1', maxItems=100;
let state={charge:'',items:[]},editing=null,isVat=false,returnFocus=null;
try {
  const saved=JSON.parse(localStorage.getItem(key));
  if (saved && typeof saved.charge==='string' && Array.isArray(saved.items)) {
    let vatSeen=false;
    const items=saved.items.slice(0,maxItems).filter(item=>{
      if (!item || typeof item.name!=='string') return false;
      if (item.vat===true && !vatSeen) { vatSeen=true; return true; }
      return item.vat===false && Number.isInteger(item.amount) && item.amount>=0 && item.amount<=999999999999;
    });
    state={charge:saved.charge.slice(0,20),items};
  }
} catch { /* An unreadable draft does not prevent using the calculator. */ }
const update=(id,txt)=>$(id).textContent=txt;
function save() {
  try {localStorage.setItem(key,JSON.stringify(state));}
  catch {update('save-note','No se pudo guardar. El cálculo sigue disponible mientras la app esté abierta.');}
}
function refresh() {
  const base=parse(charge.value);
  const indexed=state.items.findIndex(item=>item.vat);
  const {iva,profit,total}=compute(base??0,indexed>=0,state.items.filter(item=>!item.vat).map(item=>item.amount));
  const invalid=base===null && charge.value.trim()!=='';
  charge.setAttribute('aria-invalid',String(invalid));
  update('charge-note',invalid?'Escribe un monto válido en pesos, sin decimales.':'Ingresa el monto que recibiste.');
  update('gross',base===null?'—':money(base));
  update('profit',base===null?'—':money(profit));
  update('deductions',base===null && indexed>=0?'—':money(total));
  update('profit-label',base!==null && profit<0?'Tu resultado es una pérdida':'Tu ganancia es');
  $('result').classList.toggle('loss',base!==null && profit<0);
  const ivaRow=$('iva-amount');
  if (ivaRow) ivaRow.textContent=base===null?'Se calcula al ingresar el cobro':money(iva);
}
function make(tag,text,klass) {
  const element=document.createElement(tag);
  if (text) element.textContent=text;
  if (klass) element.className=klass;
  return element;
}
function renderItems() {
  const list=$('items');
  list.replaceChildren();
  $('empty').hidden=state.items.length>0;
  update('count',state.items.length);
  state.items.forEach((item,i)=>{
    const row=make('li'), info=make('div','','item-info');
    info.append(make('span',item.name,'item-name'));
    const value=make('span',item.vat?'':money(item.amount),'item-amount');
    if (item.vat) value.id='iva-amount';
    info.append(value);
    const edit=make('button','Editar','row-action'),remove=make('button','Quitar','row-action delete');
    edit.type=remove.type='button';
    edit.setAttribute('aria-label','Editar '+item.name);
    remove.setAttribute('aria-label','Quitar '+item.name);
    edit.addEventListener('click',()=>openEditor(i,edit));
    remove.addEventListener('click',()=>{
      state.items.splice(i,1);save();renderItems();
      (list.children[i]?.querySelector('.delete')??$('add')).focus();
    });
    row.append(info,edit,remove);list.append(row);
  });
  refresh();
}
function setVat(value) {
  isVat=value;
  amount.disabled=value;
  $('manual').hidden=value;
  $('vat-help').hidden=!value;
  $('vat-choice').setAttribute('aria-pressed',String(value));
}
function openEditor(index,opener) {
  if (index===null && state.items.length>=maxItems) {
    update('save-note','Puedes guardar hasta 100 gastos en un cálculo. Quita uno para agregar otro.');
    return;
  }
  returnFocus=opener;
  editing=index; const item=index===null?null:state.items[index];
  update('editor-title',item?'Editar gasto':'Agregar gasto');
  update('error','');
  nameInput.value=item?.name??'';
  amount.value=item && !item.vat?digits(item.amount):'';
  $('vat-choice').disabled=state.items.some((entry,i)=>entry.vat && i!==index);
  setVat(item?.vat??false);
  dialog.showModal();
  // The title keeps the keyboard closed so suggestions stay visible.
  $('editor-title').tabIndex=-1;
  $('editor-title').focus({preventScroll:true});
}
$('add').addEventListener('click',()=>openEditor(null,$('add')));
$('cancel').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{
  if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
  else $('add').focus({preventScroll:true});
});
$('presets').addEventListener('click',event=>{
  const b=event.target.closest('button[data-name]');
  if (!b) return;
  nameInput.value=b.dataset.name;
  setVat(b.id==='vat-choice');update('error','');
  if (isVat) $('commit').focus(); else amount.focus();
});
sheet.addEventListener('submit',event=>{
  event.preventDefault();
  const name=nameInput.value.trim(), val=parse(amount.value);
  if (!name) {update('error','Escribe un nombre para el gasto.');nameInput.focus();return;}
  if (!isVat && val===null) {update('error','Escribe un monto válido en pesos, sin decimales.');amount.focus();return;}
  const item={name,vat:isVat,amount:isVat?0:val};
  if (editing===null) state.items.push(item); else state.items[editing]=item;
  save();dialog.close();renderItems();
});
charge.value=state.charge;
charge.addEventListener('input',()=>{state.charge=charge.value;refresh();save();});
for (const field of [charge,amount]) field.addEventListener('blur',()=>{
  const n=parse(field.value);
  if (n!==null) field.value=digits(n);
  if (field===charge) {state.charge=charge.value;save();}
});
renderItems();
