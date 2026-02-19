function getValue(id) {
  return document.getElementById(id).value.trim();
}

function normalizeSn(sn) {
  return sn.replace(/\s+/g, '').toUpperCase();
}

function parseSerialBatch(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => normalizeSn(line))
    .filter(Boolean);

  return [...new Set(lines)];
}

function switchTab(targetTabId) {
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.tab === targetTabId);
  });

  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === targetTabId);
  });
}

function generateScriptBatch() {
  const frame = getValue('frame');
  const slot = getValue('slot');
  const pon = getValue('pon');
  const ontIdStart = Number(getValue('ontIdStart'));
  const lineProfile = getValue('lineProfile');
  const srvProfile = getValue('srvProfile');
  const vlan = getValue('vlan');
  const gemport = getValue('gemport');
  const servicePortStart = Number(getValue('servicePortStart'));
  const description = getValue('description');
  const serials = parseSerialBatch(getValue('serialBatch'));

  if (!slot || !pon || !vlan || !gemport || !Number.isFinite(ontIdStart) || !Number.isFinite(servicePortStart)) {
    alert('Preencha os campos obrigatórios de rede e IDs iniciais.');
    return;
  }

  if (!serials.length) {
    alert('Informe ao menos 1 serial no lote.');
    return;
  }

  const addLines = ['enable', 'config', `interface gpon ${frame}/${slot}`];
  const nativeLines = ['enable', 'config', `interface gpon ${frame}/${slot}`];
  const serviceLines = ['enable', 'config'];

  serials.forEach((sn, index) => {
    const ontId = ontIdStart + index;
    const servicePort = servicePortStart + index;
    const descPart = description ? ` desc \"${description}-${ontId}\"` : '';

    addLines.push(
      `ont add ${pon} ${ontId} sn-auth ${sn} omci ont-lineprofile-id ${lineProfile} ont-srvprofile-id ${srvProfile}${descPart}`
    );
    nativeLines.push(`ont port native-vlan ${pon} ${ontId} eth 1 vlan ${vlan} priority 0`);
    serviceLines.push(
      `service-port ${servicePort} vlan ${vlan} gpon ${frame}/${slot}/${pon} ont ${ontId} gemport ${gemport} multi-service user-vlan ${vlan} tag-transform translate`
    );
  });

  addLines.push('quit', '');
  nativeLines.push('quit', '');
  serviceLines.push('');

  document.getElementById('outputAdd').value = addLines.join('\n');
  document.getElementById('outputNative').value = nativeLines.join('\n');
  document.getElementById('outputService').value = serviceLines.join('\n');
}

async function copyAll() {
  const add = getValue('outputAdd');
  const native = getValue('outputNative');
  const service = getValue('outputService');

  if (!add || !native || !service) {
    alert('Gere os scripts antes de copiar.');
    return;
  }

  const all = `### 1) ONT ADD\n${add}\n### 2) ONT PORT NATIVE-VLAN\n${native}\n### 3) SERVICE-PORT\n${service}`;

  try {
    await navigator.clipboard.writeText(all);
    alert('Scripts copiados para a área de transferência!');
  } catch {
    alert('Falha ao copiar automaticamente.');
  }
}

function extractSerialsFromWorkbook(workbook) {
  const serialPattern = /([A-Z0-9]{16})/g;
  const found = new Set();

  workbook.SheetNames.forEach((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false });

    rows.forEach((row) => {
      row.forEach((cell) => {
        const text = String(cell || '').toUpperCase();
        const matches = text.match(serialPattern);
        if (matches) {
          matches.forEach((match) => found.add(match));
        }
      });
    });
  });

  return Array.from(found);
}

function extractFromXlsx() {
  const input = document.getElementById('xlsxFile');
  const file = input.files && input.files[0];

  if (!file) {
    alert('Selecione um arquivo XLSX/XLS primeiro.');
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const data = new Uint8Array(event.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const serials = extractSerialsFromWorkbook(workbook);
      document.getElementById('extractedSerials').value = serials.join('\n');
      alert(`Extração concluída. ${serials.length} serial(is) encontrado(s).`);
    } catch {
      alert('Não foi possível processar o arquivo XLSX.');
    }
  };

  reader.readAsArrayBuffer(file);
}

function useExtractedSerials() {
  const extracted = getValue('extractedSerials');
  if (!extracted) {
    alert('Nenhum serial extraído para usar.');
    return;
  }

  document.getElementById('serialBatch').value = extracted;
  switchTab('generator');
}

document.querySelectorAll('.tab').forEach((tabButton) => {
  tabButton.addEventListener('click', () => switchTab(tabButton.dataset.tab));
});

document.getElementById('generateBtn').addEventListener('click', generateScriptBatch);
document.getElementById('copyAllBtn').addEventListener('click', copyAll);
document.getElementById('extractBtn').addEventListener('click', extractFromXlsx);
document.getElementById('useExtractedBtn').addEventListener('click', useExtractedSerials);
