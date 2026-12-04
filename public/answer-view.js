export function blockPattern(answer,count,large=false){
 const n=Number(answer.value),cells=answer.cells;
 if(!Array.isArray(cells))return `<div class="block-result"><strong>${n} blokjes</strong><small>Vakjespatroon niet beschikbaar bij dit eerdere antwoord</small></div>`;
 const selected=new Set(cells),columns=Math.max(1,Math.min(count,answer.columns||5));
 return `<div class="block-result ${large?'block-result-large':''}"><div class="block-pattern" style="--block-columns:${columns};--block-rows:${Math.ceil(count/columns)}" role="img" aria-label="${n} van ${count} vakjes gevuld; vakjes ${cells.map(i=>i+1).join(', ')||'geen'}">${Array.from({length:count},(_,i)=>`<i class="${selected.has(i)?'filled':''}"></i>`).join('')}</div><strong>${n} ${n===1?'blokje':'blokjes'}</strong></div>`;
}
