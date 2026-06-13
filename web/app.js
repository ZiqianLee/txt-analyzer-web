// Simple web analyzer: reads dropped .txt file, analyzes words, offers download/save
const drop = document.getElementById('drop');
const picker = document.getElementById('picker');
const downloadBtn = document.getElementById('downloadBtn');
const saveFolderBtn = document.getElementById('saveFolderBtn');
const status = document.getElementById('status');
const result = document.getElementById('result');

let lastReport = null; // {name, text}

// Detect file:// protocol and warn
const isFileProtocol = location.protocol === 'file:';
if (isFileProtocol) {
  setStatus('Opened via file:// — Service Worker and folder-save features are disabled. Serve via http://localhost for full functionality.');
  // Ensure the Save button is disabled when file://
  try { saveFolderBtn.disabled = true; } catch (e) {}
}

function setStatus(t){ status.textContent = t || ''; }

drop.addEventListener('click', () => picker.click());
picker.addEventListener('change', (e)=>{ if(e.target.files[0]) handleFile(e.target.files[0]); });

['dragenter','dragover'].forEach(ev=> drop.addEventListener(ev, e=>{ e.preventDefault(); drop.classList.add('drag'); }));
['dragleave','drop'].forEach(ev=> drop.addEventListener(ev, e=>{ e.preventDefault(); drop.classList.remove('drag'); }));

drop.addEventListener('drop', (e)=>{
  e.preventDefault();
  const f = e.dataTransfer.files && e.dataTransfer.files[0];
  if (!f) return setStatus('No file dropped');
  handleFile(f);
});

async function handleFile(file){
  setStatus('Reading file...');
  result.textContent = '';
  try{
    const text = await file.text();
    const analysis = analyzeText(text);
    const base = file.name.replace(/\.[^.]+$/, '');
    const ts = new Date().toISOString().replace(/[:.]/g,'-');
    const reportName = `analysis_${ts}_${base}.txt`;
    const summaryName = `summary_${ts}_${base}.txt`;

    const lines = [];
    lines.push(`File: ${file.name}`);
    lines.push(`AnalyzedAt: ${new Date().toISOString()}`);
    lines.push(`Total words: ${analysis.totalWords}`);
    lines.push('');
    lines.push('Top words:');
    analysis.sorted.slice(0,50).forEach(([w,c],i)=> lines.push(`${i+1}. ${w} — ${c}`));

    const fullText = lines.join('\n');
    const summaryLines = [];
    summaryLines.push(`Report for ${base}`);
    summaryLines.push(`Total words: ${analysis.totalWords}`);
    summaryLines.push('Top 10:');
    analysis.sorted.slice(0,10).forEach(([w,c],i)=> summaryLines.push(`${i+1}. ${w} — ${c}`));
    const summaryText = summaryLines.join('\n');

    lastReport = { reportName, fullText, summaryName, summaryText };
    downloadBtn.disabled = false;
    saveFolderBtn.disabled = !(window.showDirectoryPicker);

    result.textContent = summaryText;
    setStatus('Analysis complete');
  }catch(err){ setStatus('Error: '+err.message); }
}

function analyzeText(text){
  const normalized = text.toLowerCase().replace(/[\u2018\u2019\u201c\u201d]/g, "'").replace(/[^a-z'\s]+/g,' ');
  const rawTokens = normalized.split(/\s+/).filter(Boolean).map(t=>t.replace(/^'+|'+$/g,''));
  const words = rawTokens.filter(w=> /[a-z]/.test(w));
  const totalWords = words.length;
  const freq = Object.create(null);
  for(const w of words) freq[w]=(freq[w]||0)+1;
  const sorted = Object.entries(freq).sort((a,b)=>b[1]-a[1]);
  return { totalWords, sorted };
}

downloadBtn.addEventListener('click', ()=>{
  if(!lastReport) return;
  const blob = new Blob([lastReport.fullText], {type:'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = lastReport.reportName; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
});

saveFolderBtn.addEventListener('click', async ()=>{
  if(!lastReport) return;
  if(!window.showDirectoryPicker) return alert('Directory API not supported in this browser.');
  try{
    const dir = await window.showDirectoryPicker();
    // write report
    const fileHandle = await dir.getFileHandle(lastReport.reportName, {create:true});
    const writable = await fileHandle.createWritable();
    await writable.write(lastReport.fullText);
    await writable.close();
    // write summary
    const sumHandle = await dir.getFileHandle(lastReport.summaryName, {create:true});
    const w2 = await sumHandle.createWritable();
    await w2.write(lastReport.summaryText);
    await w2.close();
    setStatus('Saved to folder');
  }catch(err){ setStatus('Save failed: '+err.message); }
});

// Service worker registration for offline caching (optional)
if (!isFileProtocol && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((err)=>{
    console.warn('ServiceWorker registration failed:', err);
  });
} else if (isFileProtocol) {
  console.info('Skipping service worker registration when opened via file://');
}
