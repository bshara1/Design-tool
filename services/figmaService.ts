
export const parseFigmaUrl = (url: string) => {
  try {
    // استخراج File Key: يدعم روابط /design/ و /file/
    const fileKeyMatch = url.match(/(?:file|design)\/([^\/]+)/);
    
    // استخراج Node ID: يدعم الصيغ التي تنتهي بـ & أو التي تكون في نهاية الرابط
    const nodeIdMatch = url.match(/node-id=([^&?]+)/);
    
    return {
      fileKey: fileKeyMatch ? fileKeyMatch[1] : null,
      nodeId: nodeIdMatch ? nodeIdMatch[1].replace('-', ':') : null
    };
  } catch (e) {
    console.error("Figma URL Parsing Error:", e);
    return { fileKey: null, nodeId: null };
  }
};

export const fetchFigmaImage = async (token: string, fileKey: string, nodeId: string): Promise<string> => {
  // ملاحظة: فيجما تطلب الـ Node ID بصيغة 1:1 وليس 1-1 في طلب الـ API
  const response = await fetch(`https://api.figma.com/v1/images/${fileKey}?ids=${nodeId}&format=png&scale=2`, {
    headers: {
      'X-Figma-Token': token
    }
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.err || 'فشل الاتصال بـ Figma. تأكد من صحة التوكن والصلاحيات.');
  }

  const data = await response.json();
  const imageUrl = data.images[nodeId];

  if (!imageUrl) {
    throw new Error('لم يتم العثور على العنصر (Node) المطلوب. تأكد من تحديد Frame أو Component.');
  }

  // تحويل الصورة إلى Base64 لتجنب مشاكل CORS عند معالجة البيكسلات في الـ Canvas
  const imgResponse = await fetch(imageUrl);
  const blob = await imgResponse.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};
