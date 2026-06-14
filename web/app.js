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

/**
 * 处理上传的文件，执行文本分析并生成报告
 * @param {File} file - 需要分析的文件对象
 */
async function handleFile(file){
  // 设置状态为正在读取文件
  setStatus('Reading file...');
  // 清空结果显示区域
  result.textContent = '';
  try{
    // 读取文件内容为文本
    const text = await file.text();
    // 分析文本内容
    const analysis = analyzeText(text);
    // 获取文件名（不含扩展名）
    const base = file.name.replace(/\.[^.]+$/, '');
    // 生成时间戳（替换冒号和点号为连字符）
    const ts = new Date().toISOString().replace(/[:.]/g,'-');
    // 生成报告和摘要的文件名
    const reportName = `analysis_${ts}_${base}.txt`;
    const summaryName = `summary_${ts}_${base}.txt`;

    // 准备报告内容
    const lines = [];
    // 添加文件名信息
    lines.push(`File: ${file.name}`);
    // 添加分析时间
    lines.push(`AnalyzedAt: ${new Date().toISOString()}`);
    // 添加总词数
    lines.push(`Total words: ${analysis.totalWords}`);
    // 添加空行
    lines.push('');
    // 添加标题
    lines.push('Top words:');
    // 添加前50个高频词及其计数
    analysis.sorted.slice(0,50).forEach(([w,c],i)=> lines.push(`${i+1}. ${w} — ${c}`));

    // 合并所有报告行
    const fullText = lines.join('\n');
    // 准备摘要内容
    const summaryLines = [];
    // 添加报告标题
    summaryLines.push(`Report for ${base}`);
    // 添加总词数
    summaryLines.push(`Total words: ${analysis.totalWords}`);
    // 添加标题
    summaryLines.push('Top 10:');
    // 添加前10个高频词及其计数
    analysis.sorted.slice(0,10).forEach(([w,c],i)=> summaryLines.push(`${i+1}. ${w} — ${c}`));
    // 合并所有摘要行
    const summaryText = summaryLines.join('\n');

    // 保存最后生成的报告
    lastReport = { reportName, fullText, summaryName, summaryText };
    // 启用下载按钮
    downloadBtn.disabled = false;
    // 如果支持目录选择器，则启用保存文件夹按钮
    saveFolderBtn.disabled = !(window.showDirectoryPicker);

    // 显示摘要文本
    result.textContent = summaryText;
    setStatus('Analysis complete');
  }catch(err){ setStatus('Error: '+err.message); }
  // 捕获并处理错误
}

/**
 * 分析文本，计算单词总数和词频统计
 * @param {string} text - 要分析的文本内容
 * @returns {Object} 返回包含总词数和词频排序数组的对象
 */
/**
 * 分析文本并返回单词总数和词频统计结果
 * @param {string} text - 需要分析的文本内容
 * @returns {object} 返回一个对象，包含总单词数和排序后的词频数组
 */
function analyzeText(text){
  // 将文本转换为小写，并将特殊引号替换为普通单引号，移除非字母字符
  const normalized = text.toLowerCase().replace(/[\u2018\u2019\u201c\u201d]/g, "'").replace(/[^a-z'\s]+/g,' ');
  // 将文本分割为原始标记，过滤空字符串，并去除单词开头和结尾的单引号
  const rawTokens = normalized.split(/\s+/).filter(Boolean).map(t=>t.replace(/^'+|'+$/g,''));
  // 过滤出包含至少一个字母的有效单词
  const words = rawTokens.filter(w=> /[a-z]/.test(w));
  // 计算总单词数
  const totalWords = words.length;
  // 创建词频统计对象
  const freq = Object.create(null);
  for(const w of words) freq[w]=(freq[w]||0)+1;
  // 将词频对象转换为数组并按词频降序排序
  const sorted = Object.entries(freq).sort((a,b)=>b[1]-a[1]);
  // 返回包含总单词数和排序后词频数组的对象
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
