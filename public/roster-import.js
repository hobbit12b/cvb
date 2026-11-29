const clean = value => String(value ?? '').trim();
const normalized = value => clean(value).toLowerCase().replace(/\s+/g, ' ');
export function readRosterRows(rows) {
  const header = (rows[0] || []).map(normalized);
  const nameColumn = header.indexOf('naam leerling');
  const iconColumn = header.indexOf('pictonummer');
  if (nameColumn < 0 || iconColumn < 0) throw Error('De eerste rij moet Naam leerling en Pictonummer bevatten.');
  const groups = header.map((name, index) => ({name: clean(rows[0][index]), index})).filter(g => /^groep\s/.test(normalized(g.name)));
  const pupils = [];
  rows.slice(1).forEach((row, index) => {
    if (row.every(v => !clean(v))) return;
    const name = clean(row[nameColumn]), number = Number(row[iconColumn]);
    if (!name || name.length > 40) throw Error(`Rij ${index + 2}: vul een voornaam van maximaal 40 tekens in.`);
    if (!Number.isInteger(number) || number < 1 || number > 42) throw Error(`Rij ${index + 2}: kies een pictonummer van 1 t/m 42.`);
    const memberships = groups.filter(g => /^(x|1|ja|true|✓)$/i.test(clean(row[g.index]))).map(g => g.name);
    pupils.push({name, number, groups: memberships});
  });
  if (!pupils.length) throw Error('Dit werkblad bevat geen leerlingen.');
  if (pupils.length > 100) throw Error('Open maximaal 100 leerlingen tegelijk.');
  return {pupils, groups: groups.map(g => g.name)};
}
export function selectRosterGroup(parsed, group = '') {
  return parsed.pupils.filter(p => !group || p.groups.includes(group));
}
