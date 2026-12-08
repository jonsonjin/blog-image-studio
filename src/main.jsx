import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const characters = Array.from({ length: 11 }, (_, i) => ({
  id: `p${String(i + 1).padStart(2, '0')}`,
  src: `./images/character/p${String(i + 1).padStart(2, '0')}.png`,
}));

const DEFAULTS = { x: 600, y: 438, scale: 1, flipped: false };
const SIZES = { facebook: { label: 'Facebook', width: 1200, height: 630, ratio: '1200 × 630' }, line: { label: 'LINE', width: 600, height: 600, ratio: '600 × 600' } };
const getFormatDefaults = (currentFormat) => currentFormat === 'line'
  ? { x: 300, y: 425, scale: 0.82, flipped: false }
  : DEFAULTS;
const getOverlayDefaults = (currentFormat) => currentFormat === 'line'
  ? { x: 145, y: 430, scale: 0.48, flipped: false }
  : { x: 855, y: 430, scale: 0.58, flipped: false };

function drawCover(ctx, image, width, height) {
  const imageRatio = image.width / image.height;
  const canvasRatio = width / height;
  let sourceWidth = image.width;
  let sourceHeight = image.height;
  let sourceX = 0;
  let sourceY = 0;
  if (imageRatio > canvasRatio) {
    sourceWidth = image.height * canvasRatio;
    sourceX = (image.width - sourceWidth) / 2;
  } else {
    sourceHeight = image.width / canvasRatio;
    sourceY = (image.height - sourceHeight) / 2;
  }
  ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
}

function App() {
  const [title, setTitle] = useState('甘胺酸亞鐵4大好處！');
  const [content, setContent] = useState('補鐵功效、吃法、注意事項');
  const [selectedId, setSelectedId] = useState('p01');
  const [format, setFormat] = useState('facebook');
  const [textGap, setTextGap] = useState(2);
  const [overlay, setOverlay] = useState(null);
  const [moveTarget, setMoveTarget] = useState('character');
  const [uploadMessage, setUploadMessage] = useState('');
  const uploadRef = useRef(null);
  const [character, setCharacter] = useState(DEFAULTS);
  const [dragging, setDragging] = useState(false);
  const previewRef = useRef(null);
  const activeCharacter = useMemo(() => characters.find((item) => item.id === selectedId), [selectedId]);

  const updateCharacter = (changes) => setCharacter((current) => ({ ...current, ...changes }));
  const updateOverlay = (changes) => setOverlay((current) => current ? { ...current, ...changes } : current);
  const resetPosition = () => { const defaults = getFormatDefaults(format); updateCharacter({ x: defaults.x, y: defaults.y }); };
  const resetSize = () => updateCharacter({ scale: getFormatDefaults(format).scale });
  const resetAll = () => setCharacter(getFormatDefaults(format));

  const move = (dx, dy) => updateCharacter({ x: character.x + dx, y: character.y + dy });
  const changeScale = (amount) => updateCharacter({ scale: Math.min(1.5, Math.max(0.55, Number((character.scale + amount).toFixed(2)))) });

  const onPointerDown = (event, target = moveTarget) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setMoveTarget(target);
    setDragging(true);
  };
  const onPointerMove = (event) => {
    if (!dragging || !previewRef.current) return;
    const bounds = previewRef.current.getBoundingClientRect();
    const scale = bounds.width / SIZES[format].width;
    const current = moveTarget === 'overlay' ? overlay : character;
    if (!current) return;
    const update = moveTarget === 'overlay' ? updateOverlay : updateCharacter;
    update({
      x: Math.max(80, Math.min(SIZES[format].width - 80, current.x + event.movementX / scale)),
      y: Math.max(80, Math.min(SIZES[format].height - 20, current.y + event.movementY / scale)),
    });
  };
  const onPointerUp = () => setDragging(false);

  useEffect(() => {
    const release = () => setDragging(false);
    window.addEventListener('pointerup', release);
    return () => window.removeEventListener('pointerup', release);
  }, []);

  const download = async () => {
    const output = document.createElement('canvas');
    const size = SIZES[format];
    output.width = size.width;
    output.height = size.height;
    const ctx = output.getContext('2d');
    const background = new Image();
    const person = new Image();
    const extra = overlay ? new Image() : null;
    background.src = './images/bg.png';
    person.src = activeCharacter.src;
    if (extra) extra.src = overlay.src;
    await Promise.all([background.decode(), person.decode(), extra ? extra.decode() : Promise.resolve()]);
    drawCover(ctx, background, size.width, size.height);
    ctx.fillStyle = '#386b00';
    ctx.font = `700 ${format === 'line' ? 47 : 65}px "Noto Sans TC", sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(title, format === 'line' ? 33 : 96, format === 'line' ? 66 : 71);
    ctx.fillStyle = '#427ba3';
    ctx.font = `400 ${format === 'line' ? 45 : 60}px "Noto Sans TC", sans-serif`;
    const titleSize = format === 'line' ? 47 : 65;
    const titleTop = format === 'line' ? 66 : 71;
    ctx.fillText(content, format === 'line' ? 33 : 96, titleTop + titleSize * 1.25 + textGap);
    if (extra && overlay.visible !== false) {
      const extraWidth = 500 * overlay.scale;
      const extraHeight = 500 * overlay.scale;
      ctx.save();
      ctx.translate(overlay.x, overlay.y);
      ctx.scale(overlay.flipped ? -1 : 1, 1);
      ctx.drawImage(extra, -extraWidth / 2, -extraHeight / 2, extraWidth, extraHeight);
      ctx.restore();
    }
    const drawWidth = 500 * character.scale;
    const drawHeight = 500 * character.scale;
    ctx.save();
    ctx.translate(character.x, character.y);
    ctx.scale(character.flipped ? -1 : 1, 1);
    ctx.drawImage(person, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
    ctx.restore();
    const link = document.createElement('a');
    link.download = `blog-image-${format}.png`;
    link.href = output.toDataURL('image/png');
    link.click();
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.type !== 'image/png') {
      setUploadMessage('請上傳透明背景 PNG 圖片');
      return;
    }
    const src = URL.createObjectURL(file);
    const image = new Image();
    image.src = src;
    await image.decode();
    const checkCanvas = document.createElement('canvas');
    checkCanvas.width = Math.min(image.width, 80);
    checkCanvas.height = Math.min(image.height, 80);
    const checkContext = checkCanvas.getContext('2d', { willReadFrequently: true });
    checkContext.drawImage(image, 0, 0, checkCanvas.width, checkCanvas.height);
    const alpha = checkContext.getImageData(0, 0, checkCanvas.width, checkCanvas.height).data;
    const hasTransparency = Array.from(alpha).some((value, index) => index % 4 === 3 && value < 250);
    if (!hasTransparency) {
      URL.revokeObjectURL(src);
      setUploadMessage('這張 PNG 沒有透明背景，請換一張透明 PNG 圖片');
      return;
    }
    setUploadMessage('已加入附加圖片');
    setOverlay({ ...getOverlayDefaults(format), src, name: file.name, visible: true });
  };

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand-mark">D</div>
      <div><p className="brand-kicker">DAIKEN BLOG</p><h1>部落格圖片工作室</h1></div>
      <div className="topbar-note">快速製作一致、好讀的社群圖片</div>
    </header>
    <section className="workspace">
      <aside className="control-panel">
        <div className="panel-intro"><span className="eyebrow">IMAGE BUILDER</span><h2>設定你的圖片</h2><p>輸入文字、挑選角色，再微調畫面位置。</p></div>
        <section className="control-section">
          <label htmlFor="title">標題文字</label>
          <textarea id="title" rows="2" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="field-meta"><span>標題 · 粗體</span><span>{title.length} 字</span></div>
        </section>
        <section className="control-section">
          <label htmlFor="content">內容文字</label>
          <textarea id="content" rows="2" value={content} onChange={(e) => setContent(e.target.value)} />
          <div className="field-meta"><span>內容 · 標準</span><span>{content.length} 字</span></div>
        </section>
        <section className="control-section">
          <div className="section-heading"><label>選擇角色</label><span className="selected-label">{selectedId.toUpperCase()}</span></div>
          <div className="character-grid">{characters.map((item) => <button className={`character-option ${selectedId === item.id ? 'selected' : ''}`} key={item.id} onClick={() => { setSelectedId(item.id); setCharacter(DEFAULTS); }} aria-label={`選擇角色 ${item.id}`}><img src={item.src} alt={`角色 ${item.id}`} /></button>)}</div>
        </section>
        <section className="control-section gap-section">
          <div className="section-heading"><label htmlFor="text-gap">標題與內文間距</label><span className="selected-label">{textGap}px</span></div>
          <input id="text-gap" className="range-input" type="range" min="0" max="24" step="1" value={textGap} onChange={(e) => setTextGap(Number(e.target.value))} />
          <div className="range-labels"><span>更緊密</span><span>更寬鬆</span></div>
        </section>
        <section className="control-section adjustment-section">
          <div className="section-heading"><label>角色調整</label><button className="text-button" onClick={resetAll}>全部重設</button></div>
          <div className="adjust-row"><span>位置</span><div className="move-pad"><button onClick={() => move(0, -20)} aria-label="向上移動">↑</button><button onClick={() => move(-20, 0)} aria-label="向左移動">←</button><button onClick={() => move(20, 0)} aria-label="向右移動">→</button><button onClick={() => move(0, 20)} aria-label="向下移動">↓</button></div><button className="icon-action" onClick={resetPosition}>重設</button></div>
          <div className="adjust-row"><span>大小</span><div className="stepper"><button onClick={() => changeScale(-0.05)} aria-label="縮小">−</button><span>{Math.round(character.scale * 100)}%</span><button onClick={() => changeScale(0.05)} aria-label="放大">＋</button></div><button className="icon-action" onClick={resetSize}>預設</button></div>
          <div className="adjust-row"><span>方向</span><button className={`flip-button ${character.flipped ? 'active' : ''}`} onClick={() => updateCharacter({ flipped: !character.flipped })}><span>↔</span>{character.flipped ? '已反轉' : '左右反轉'}</button></div>
        </section>
        <section className="control-section upload-section">
          <div className="section-heading"><label>附加圖片</label>{overlay && <button className="text-button" onClick={() => { URL.revokeObjectURL(overlay.src); setOverlay(null); setUploadMessage(''); }}>移除</button>}</div>
          <input ref={uploadRef} className="file-input" type="file" accept="image/png" onChange={handleUpload} />
          <button className="upload-button" onClick={() => uploadRef.current?.click()}><span>＋</span>{overlay ? '更換 PNG 圖片' : '上傳透明 PNG 圖片'}</button>
          <p className="upload-help">僅支援透明背景 PNG 圖片</p>
          {overlay && <div className="uploaded-file"><span className="file-check">✓</span><span className="uploaded-name">{overlay.name}</span><button className="visibility-button" onClick={() => updateOverlay({ visible: overlay.visible === false })}>{overlay.visible === false ? '顯示' : '隱藏'}</button></div>}
          {overlay && <div className="overlay-tools"><div className="adjust-row"><span>位置</span><div className="move-pad"><button onClick={() => updateOverlay({ y: overlay.y - 20 })}>↑</button><button onClick={() => updateOverlay({ x: overlay.x - 20 })}>←</button><button onClick={() => updateOverlay({ x: overlay.x + 20 })}>→</button><button onClick={() => updateOverlay({ y: overlay.y + 20 })}>↓</button></div><button className="icon-action" onClick={() => updateOverlay({ ...getOverlayDefaults(format) })}>重設</button></div><div className="adjust-row"><span>大小</span><div className="stepper"><button onClick={() => updateOverlay({ scale: Math.max(.25, Number((overlay.scale - .05).toFixed(2))) })}>−</button><span>{Math.round(overlay.scale * 100)}%</span><button onClick={() => updateOverlay({ scale: Math.min(1.5, Number((overlay.scale + .05).toFixed(2))) })}>＋</button></div><button className="icon-action" onClick={() => updateOverlay({ scale: getOverlayDefaults(format).scale })}>預設</button></div><div className="adjust-row"><span>方向</span><button className={`flip-button ${overlay.flipped ? 'active' : ''}`} onClick={() => updateOverlay({ flipped: !overlay.flipped })}><span>↔</span>{overlay.flipped ? '已反轉' : '左右反轉'}</button></div></div>}
          {uploadMessage && <p className={`upload-message ${uploadMessage.startsWith('已') ? 'success' : 'error'}`}>{uploadMessage}</p>}
        </section>
      </aside>
      <section className="preview-panel">
        <div className="preview-header"><div><span className="eyebrow">LIVE PREVIEW</span><h2>預覽你的社群圖片</h2></div><div className="format-switcher">{Object.entries(SIZES).map(([key, size]) => <button key={key} className={format === key ? 'active' : ''} onClick={() => { setFormat(key); setCharacter(getFormatDefaults(key)); }}>{size.label}<small>{size.ratio}</small></button>)}</div></div>
        <div className="preview-stage"><div className={`preview-canvas ${format}`} ref={previewRef} style={{ aspectRatio: `${SIZES[format].width} / ${SIZES[format].height}`, '--text-gap': `${(textGap / SIZES[format].width) * 100}cqw` }}><img className="background-image" src="./images/bg.png" alt="米色紋理背景" /><div className="preview-copy"><div className="preview-title">{title || '輸入標題文字'}</div><div className="preview-content">{content || '輸入內容文字'}</div></div>{overlay && <img className={`preview-overlay ${overlay.flipped ? 'flipped' : ''} ${overlay.visible === false ? 'is-hidden' : ''}`} src={overlay.src} alt="附加圖片" style={{ left: `${(overlay.x / SIZES[format].width) * 100}%`, top: `${(overlay.y / SIZES[format].height) * 100}%`, width: `${(500 * overlay.scale / SIZES[format].width) * 100}%`, pointerEvents: moveTarget === 'overlay' ? 'auto' : 'none' }} onPointerDown={(event) => onPointerDown(event, 'overlay')} onPointerMove={onPointerMove} onPointerUp={onPointerUp} draggable="false" />}{<img className={`preview-character ${character.flipped ? 'flipped' : ''}`} src={activeCharacter.src} alt={`目前角色 ${selectedId}`} style={{ left: `${(character.x / SIZES[format].width) * 100}%`, top: `${(character.y / SIZES[format].height) * 100}%`, width: `${(500 * character.scale / SIZES[format].width) * 100}%`, pointerEvents: moveTarget === 'character' ? 'auto' : 'none' }} onPointerDown={(event) => onPointerDown(event, 'character')} onPointerMove={onPointerMove} onPointerUp={onPointerUp} draggable="false" />}</div><p className="drag-hint">拖曳目前選取的圖層可直接調整位置</p></div>
        <div className="preview-target-bar"><div><span className="target-label">目前移動對象</span><strong>{moveTarget === 'character' ? '人物' : '附加物件'}</strong></div><div className="target-switch"><button className={moveTarget === 'character' ? 'active' : ''} onClick={() => setMoveTarget('character')}>移動人物</button><button className={moveTarget === 'overlay' ? 'active' : ''} disabled={!overlay} onClick={() => overlay && setMoveTarget('overlay')}>移動附加物件</button></div></div>
        <div className="preview-footer"><div className="status"><span className="status-dot"></span><span>已套用思源黑體與品牌色彩</span></div><button className="download-button" onClick={download}><span>↓</span>下載 {SIZES[format].label} 圖片</button></div>
      </section>
    </section>
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
