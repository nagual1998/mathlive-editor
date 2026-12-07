const fileInput = document.querySelector('#image-file');
const preview = document.querySelector('#image-preview');
const recognizeButton = document.querySelector('#recognize-image');
const progressBar = document.querySelector('#ocr-progress');
const ocrStatus = document.querySelector('#ocr-status');

export function setupImageOcr(onRecognized) {
  let imageUrl = null;
  let busy = false;

  function clearImage() {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = null;
    preview.removeAttribute('src');
    preview.hidden = true;
    fileInput.value = '';
    recognizeButton.disabled = true;
    progressBar.hidden = true;
    ocrStatus.textContent = '';
  }

  function selectImage(file) {
    if (busy || !file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      ocrStatus.textContent = 'PNG・JPEG・WebP 画像を選んでください。';
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      ocrStatus.textContent = '20 MB 以下の画像を選んでください。';
      return;
    }

    clearImage();
    imageUrl = URL.createObjectURL(file);
    preview.src = imageUrl;
    preview.hidden = false;
    recognizeButton.disabled = false;
    ocrStatus.textContent = '画像を取り込みました。「画像を読み取る」を押してください。';
  }

  fileInput.addEventListener('change', () => selectImage(fileInput.files?.[0]));

  document.addEventListener('paste', (event) => {
    const item = [...(event.clipboardData?.items ?? [])].find((entry) => entry.type.startsWith('image/'));
    if (!item) return;
    const file = item.getAsFile();
    if (!file) return;
    event.preventDefault();
    selectImage(file);
  });

  recognizeButton.addEventListener('click', async () => {
    if (!imageUrl || busy) return;
    busy = true;
    recognizeButton.disabled = true;
    fileInput.disabled = true;
    progressBar.hidden = false;
    progressBar.value = 0;
    ocrStatus.textContent = 'ローカルの数式認識モデルを読み込み中です。';

    try {
      const { recognizeFormula } = await import('./vendor/mathorium/pix2text.ts');
      const result = await recognizeFormula(imageUrl, {
        maxNewTokens: 256,
        collectAlternatives: true,
        onProgress: (value, message) => {
          progressBar.value = value;
          if (message.startsWith('Reading formula')) ocrStatus.textContent = '数式を認識中です。';
        },
      });
      if (result.degenerate || !result.latex.trim()) {
        throw new Error('No reliable formula was recognized');
      }
      onRecognized(result.latex);
      ocrStatus.textContent = 'LaTeX の候補を入力しました。確認・修正してから「数式に反映」を押してください。';
    } catch (error) {
      console.error('数式画像の認識に失敗しました:', error);
      ocrStatus.textContent = '数式を読み取れませんでした。数式部分を切り取った鮮明な画像で試してください。';
    } finally {
      busy = false;
      fileInput.disabled = false;
      recognizeButton.disabled = !imageUrl;
      progressBar.hidden = true;
    }
  });

  return { clearImage };
}
