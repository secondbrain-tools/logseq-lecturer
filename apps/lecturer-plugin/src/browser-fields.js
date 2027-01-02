/** The ribbon and field search explain the same containment and source rules used on save. */
export function browserFieldHint(key, values) {
  if (key === 'browser_initial' || key === 'browser_locked') {
    if (!values.$context?.includes('browser')) {
      if (values.$insideBrowser)
        return 'Set Initial placement and Lock pane on the Group directly inside the Browser.';
      return 'Place this ' + (values.block_type === 'group' ? 'Group' : 'Browser Pane') +
        ' directly inside a Browser to set Initial placement and Lock pane.';
    }
    if (key === 'browser_locked' && values.browser_initial === 'tab' && values.browser_locked !== true)
      return 'Choose Shown under Initial placement before locking this tab.';
  }
  if (values.$insideBrowser && ['browser_display','browser_size','browser_height','browser_session'].includes(key))
    return 'Set this on the enclosing Browser.';
  const source = values.browser_source;
  if (key === 'browser_service' && source !== 'service') return 'Choose Service under Page source.';
  if (['project_source','project_key','project_action','project_step'].includes(key)) {
    if (source !== 'code-server') return 'Choose Code server under Page source.';
    if (key !== 'project_source' && values.project_source !== 'project') return 'Choose Workspace project under Project source.';
    if (key === 'project_step' && !['add','replace'].includes(values.project_action)) return 'Choose Add or Replace under Project action.';
  }
  if (source === 'code-server' && values.project_source === 'project' && key === 'project_directory')
    return 'Choose Runtime directory under Project source.';
  if (!source) return '';
  if (key === 'browser_url' && source !== 'website') return 'Choose Website under Page source.';
  if ((key === 'port' || key === 'domain_preset') && source !== 'preview')
    return 'Choose Local preview under Page source, then open Connection.';
  if (key === 'project_directory' && source !== 'code-server')
    return 'Choose Code server under Page source, then open Connection.';
  return '';
}

export function browserFieldAllowed(key, values) {
  return !browserFieldHint(key, values);
}

export function liveCodingPair(project, port, mode='port') {
  project = project.trim();
  if (!project || /^(?:\/|[a-z]:)|\\|(?:^|\/)\.\.(?:\/|$)/i.test(project))
    throw Error('Choose a project relative to the code-server runtime.');
  if (mode==='service' && !/^[a-z0-9_-]+$/.test(port))
    throw Error('Enter a runtime ID such as vite.');
  if (mode!=='service' && (!/^\d+$/.test(port) || Number(port)<1 || Number(port)>65535))
    throw Error('Enter the port of the separate preview (1–65535).');
  return [
    {title:'Editor', values:{browser_source:'code-server', project_directory:project, browser_locked:true}},
    {title:'Preview', values:mode==='service'?{browser_source:'service',browser_service:port}:{browser_source:'preview', port:Number(port)}}
  ];
}

/** Each operation must re-read the parent and children. Never replace an existing value. */
export async function applyLiveCodingPreset(pair, {read, create, tag, save}) {
  function verify(rows) {
    if (rows.length > pair.length) throw Error('Use an empty Browser.');
    for (const [index,row] of rows.entries()) {
      const expected=pair[index];
      if (row.title !== expected.title || row.kind && row.kind !== 'browser-pane' ||
          Object.entries(row.values).some(([k,v])=>v!=null && v!==expected.values[k]))
        throw Error('Existing content differs from the preview. Review the Browser before retrying.');
    }
    return rows;
  }
  for (const [index,entry] of pair.entries()) {
    let rows=verify(await read());
    if (!rows[index]) {
      await create(entry.title);
      rows=verify(await read());
    }
    const uuid=rows[index]?.uuid;
    if (!uuid) throw Error('Could not verify the new block.');
    const check=async()=>{
      const row=verify(await read())[index];
      if (row?.uuid!==uuid) throw Error('The child order changed.');
      return row;
    };
    if (!rows[index].kind) await tag(uuid);
    for (const [field,input] of Object.entries(entry.values)) {
      const row=await check();
      if (row.kind!=='browser-pane') throw Error('Browser Pane tag was not stored.');
      if (row.values[field] == null) await save(row,field,input);
      if ((await check()).values[field]!==input) throw Error('Could not verify '+field+'.');
    }
  }
  const final=verify(await read());
  if (!pair.every((entry,i)=>final[i]?.kind==='browser-pane' &&
      Object.entries(entry.values).every(([k,v])=>final[i].values[k]===v)))
    throw Error('The pair changed during creation.');
}
