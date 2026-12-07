import { DiffResult, ImageMeta } from '../types';

export const getImageMetadata = (dataUrl: string, name?: string): Promise<ImageMeta> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight, name });
    img.onerror = () => reject(new Error('Unable to read image dimensions.'));
    img.src = dataUrl;
  });
};

export const compareImages = async (
  img1Url: string,
  img2Url: string,
  threshold = 18
): Promise<DiffResult> => {
  const loadImg = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load one of the images for comparison.'));
      img.src = url;
    });
  };

  const [img1, img2] = await Promise.all([loadImg(img1Url), loadImg(img2Url)]);

  const width = img1.naturalWidth || img1.width;
  const height = img1.naturalHeight || img1.height;

  const canvas1 = document.createElement('canvas');
  const canvas2 = document.createElement('canvas');
  const diffCanvas = document.createElement('canvas');

  [canvas1, canvas2, diffCanvas].forEach((c) => {
    c.width = width;
    c.height = height;
  });

  const ctx1 = canvas1.getContext('2d');
  const ctx2 = canvas2.getContext('2d');
  const ctxDiff = diffCanvas.getContext('2d');

  if (!ctx1 || !ctx2 || !ctxDiff) {
    throw new Error('Browser Canvas 2D context is unavailable.');
  }

  ctx1.drawImage(img1, 0, 0, width, height);
  ctx2.drawImage(img2, 0, 0, width, height);

  const data1 = ctx1.getImageData(0, 0, width, height).data;
  const data2 = ctx2.getImageData(0, 0, width, height).data;
  const diffImageData = ctxDiff.createImageData(width, height);
  const diffData = diffImageData.data;

  let mismatchedPixels = 0;
  const channelThreshold = Math.max(0, threshold) * 3;

  for (let i = 0; i < data1.length; i += 4) {
    const r1 = data1[i];
    const g1 = data1[i + 1];
    const b1 = data1[i + 2];
    const a1 = data1[i + 3];

    const r2 = data2[i];
    const g2 = data2[i + 1];
    const b2 = data2[i + 2];
    const a2 = data2[i + 3];

    const diff =
      Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2) + Math.abs(a1 - a2);

    if (diff > channelThreshold) {
      mismatchedPixels++;
      // Intensity-weighted crimson highlight for clear visual inspection
      const intensity = Math.min(1, diff / 255);
      diffData[i] = 239;
      diffData[i + 1] = Math.round(40 * (1 - intensity));
      diffData[i + 2] = Math.round(68 * (1 - intensity * 0.5));
      diffData[i + 3] = 240;
    } else {
      const avg = Math.round(0.299 * r1 + 0.587 * g1 + 0.114 * b1);
      diffData[i] = avg;
      diffData[i + 1] = avg;
      diffData[i + 2] = avg;
      diffData[i + 3] = 75;
    }
  }

  ctxDiff.putImageData(diffImageData, 0, 0);

  const totalPixels = Math.max(1, width * height);

  return {
    diffImageUrl: diffCanvas.toDataURL('image/png'),
    matchPercentage: ((totalPixels - mismatchedPixels) / totalPixels) * 100,
    totalPixels,
    mismatchedPixels,
    threshold,
    dimensions: {
      expected: { width: img1.naturalWidth || img1.width, height: img1.naturalHeight || img1.height },
      actual: { width: img2.naturalWidth || img2.width, height: img2.naturalHeight || img2.height },
    },
  };
};
