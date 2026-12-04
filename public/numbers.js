export const numberRanges=[3,5,6,10,12,20];
export function numberLayout(round){
 const two=round.rangeMax===20,zero=two&&round.includeZero===true,columns=two?(zero?11:10):round.numbers.length;
 return {columns,rows:two?2:1,items:round.numbers.map((value,index)=>({value,index,row:two&&value>10?2:1,column:two?(value===0?1:((value-1)%10)+1+(zero?1:0)):index+1}))};
}
export function numberGrid(round,interactive=true){
 const layout=numberLayout(round),tag=interactive?'button':'div';
 return `<div class="number-grid" style="--number-columns:${layout.columns};--number-rows:${layout.rows}">${layout.items.map(p=>`<${tag} class="number-cell" style="grid-row:${p.row};grid-column:${p.column}" ${interactive?`data-number-choice="${p.index}" aria-label="${p.value}" aria-pressed="false"`:''}>${p.value}</${tag}>`).join('')}</div>`;
}
export function bindNumberSelection(root,round,submit){
 let selected=null,submitted=false;const buttons=[...root.querySelectorAll('[data-number-choice]')],confirm=root.querySelector('#submit');
 buttons.forEach(b=>b.onclick=()=>{if(submitted)return;selected=b.dataset.numberChoice==='unknown'?'unknown':Number(b.dataset.numberChoice);buttons.forEach(x=>{const on=x===b;x.classList.toggle('selected',on);x.setAttribute('aria-pressed',String(on));});confirm.disabled=false;});
 confirm.onclick=()=>{if(selected===null||submitted)return;submitted=true;confirm.disabled=true;submit(selected,round.id);};
}
