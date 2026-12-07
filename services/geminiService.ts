
import { GoogleGenAI, Type } from "@google/genai";
import { AuditIssue } from "../types";

export const analyzeDesignDiff = async (
  figmaDataUrl: string, 
  actualDataUrl: string, 
  targetWidth: number, 
  targetHeight: number
): Promise<AuditIssue[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const extractBase64 = (dataUrl: string) => dataUrl.split(',')[1];

  const prompt = `You are a Senior UI/UX Designer and Frontend QA Engineer.
Compare the Figma Design (Image 1) with the Implementation Screenshot (Image 2).
The Target Resolution for this build is ${targetWidth}x${targetHeight} pixels.

Identify visual discrepancies including:
1. Spacing and Alignment issues.
2. Typography mismatches.
3. Color and Brand consistency.
4. Scale and Aspect Ratio: Specifically check if elements look stretched, squashed, or poorly scaled for the ${targetWidth}x${targetHeight} viewport.

Return a JSON array of issues. 
Each issue MUST have:
- title: concise title.
- description: clear explanation.
- severity: 'low', 'medium', 'high', 'critical'.
- category: 'layout', 'typography', 'color', 'spacing', 'resolution', 'other'.
- expected: specific design requirement.
- actual: visible implementation flaw.

If the provided implementation image doesn't match the target resolution, include a "Resolution Mismatch" issue in the array.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { text: prompt },
          { inlineData: { mimeType: "image/png", data: extractBase64(figmaDataUrl) } },
          { inlineData: { mimeType: "image/png", data: extractBase64(actualDataUrl) } }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              severity: { type: Type.STRING },
              category: { type: Type.STRING },
              expected: { type: Type.STRING },
              actual: { type: Type.STRING },
            },
            required: ["title", "description", "severity", "category", "expected", "actual"],
          }
        }
      }
    });

    const issues = JSON.parse(response.text || "[]");
    return issues.map((issue: any, index: number) => ({
      ...issue,
      id: `issue-${Date.now()}-${index}`
    }));
  } catch (error) {
    console.error("Gemini Audit Error:", error);
    return [];
  }
};
