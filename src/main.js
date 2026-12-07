import { MathfieldElement } from 'mathlive';
import { setupImageOcr } from './image-ocr.js';
import 'mathlive/fonts.css';
import './style.css';

MathfieldElement.soundsDirectory = '/sounds';

const formula = document.querySelector('#formula');
const latex = document.querySelector('#latex');
const applyLatex = document.querySelector('#apply-latex');
const reset = document.querySelector('#reset');
const copy = document.querySelector('#copy');
const copyImage = document.querySelector('#copy-image');
const status = document.querySelector('#status');
const { clearImage } = setupImageOcr((recognizedLatex) => {
  latex.value = recognizedLatex;
  status.textContent = '変更はまだ数式に反映されていません。';
});

function updateLatex() {
  latex.value = formula.value;
  status.textContent = '';
}

customElements.whenDefined('math-field').then(() => {
  updateLatex();
  formula.addEventListener('input', updateLatex);
  applyLatex.addEventListener('click', () => {
    formula.setValue(latex.value);
    updateLatex();
    status.textContent = '数式に反映しました。';
  });
  reset.addEventListener('click', () => {
    formula.setValue('');
    updateLatex();
    clearImage();
    formula.focus();
  });
});

latex.addEventListener('input', () => {
  status.textContent = '変更はまだ数式に反映されていません。';
});

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(latex.value);
    status.textContent = 'LaTeX をコピーしました。';
  } catch {
    status.textContent = 'コピーできませんでした。LaTeX 欄を選択してコピーしてください。';
  }
});

async function createFormulaPng(mathml) {
  const preview = document.createElement('div');
  preview.style.cssText = 'position:fixed;left:-10000px;top:0;display:inline-block;white-space:nowrap;font:32px "Cambria Math",serif;';
  preview.innerHTML = `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">${mathml}</math>`;
  document.body.append(preview);

  const width = Math.max(1, Math.ceil(preview.getBoundingClientRect().width)) + 32;
  const height = Math.max(1, Math.ceil(preview.getBoundingClientRect().height)) + 32;
  const math = new XMLSerializer().serializeToString(preview.firstElementChild);
  preview.remove();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject x="16" y="16" width="${width - 32}" height="${height - 32}"><div xmlns="http://www.w3.org/1999/xhtml" style="display:inline-block;white-space:nowrap;font:32px 'Cambria Math',serif;color:#202735">${math}</div></foreignObject></svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();

  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const context = canvas.getContext('2d');
  context.scale(2, 2);
  context.drawImage(image, 0, 0, width, height);

  return await new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('PNG conversion failed')), 'image/png');
  });
}

copyImage.addEventListener('click', async () => {
  if (!formula.value.trim()) {
    status.textContent = '数式を入力してください。';
    return;
  }

  try {
    const image = createFormulaPng(formula.getValue('math-ml'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': image })]);
    status.textContent = '数式の画像をコピーしました。';
  } catch (error) {
    console.error('画像のコピーに失敗しました:', error);
    status.textContent = '画像をコピーできませんでした。ページを再読み込みして、もう一度お試しください。';
  }
});
