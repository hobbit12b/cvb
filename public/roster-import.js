const clean = value => String(value ?? '').trim();
export function readRosterRows(rows) {
  // The school workbook has a fixed A/B/D/E/F layout. Column C is descriptive.
  const nameColumn = 0, iconColumn = 1;
  const first = rows.findIndex(row => row.some(v => clean(v)));
  const hasHeader = first >= 0 && /naam|leerling/i.test(clean(rows[first][0])) && /picto|icoon|nummer/i.test(clean(rows[first][1]));
  const normalizeGroup = value => {const label=clean(value).replace(/[–—]/g,'-');return /^(groep\s*)?(1|2|1\s*-\s*2)$/i.test(label)?'Groep '+label.replace(/^groep\s*/i,'').replace(/\s/g,''):label;};
  const groups = hasHeader ? rows[first].slice(3).map((value,i)=>({name:normalizeGroup(value),index:i+3})).filter(g=>g.name) : [{name:'Groep 1',index:3},{name:'Groep 2',index:4},{name:'Groep 1-2',index:5}];

  if(new Set(groups.map(g=>g.name.toLowerCase())).size!==groups.length)throw Error('Geef iedere indeling een eigen kolomnaam.');
  const start = first < 0 ? rows.length : first + (hasHeader ? 1 : 0);
  const pupils = [];
  rows.slice(start).forEach((row, index) => {
    if (row.every(v => !clean(v))) return;
    const name = clean(row[nameColumn]), number = clean(row[iconColumn]) ? Number(row[iconColumn]) : null;
    if (!name || name.length > 40) throw Error(`Rij ${index + start + 1}: vul een voornaam van maximaal 40 tekens in.`);
    if (number !== null && (!Number.isInteger(number) || number < 1 || number > 42)) throw Error(`Rij ${index + start + 1}: kies een pictonummer van 1 t/m 42, of laat het leeg om later een icoon te kiezen.`);
    const memberships = groups.filter(g => /^(x|×|✕|✖|✗|✘|☒|1|ja|true|✓|✔|☑)$/i.test(clean(row[g.index]))).map(g => g.name);
    pupils.push({name, number, groups: memberships});
  });
  if (!pupils.length) throw Error('Dit werkblad bevat geen leerlingen.');
  if(!groups.length)throw Error('Geen indelingen gevonden. Zet vanaf kolom D de naam van iedere indeling bovenaan en kruisjes bij de leerlingen.');
  if (pupils.length > 100) throw Error('Open maximaal 100 leerlingen tegelijk.');
  return {pupils, groups: groups.map(g => g.name)};
}
export function selectRosterGroup(parsed, group = '') {
  return parsed.pupils.filter(p => !group || p.groups.includes(group));
}
