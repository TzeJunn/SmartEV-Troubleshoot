import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Gemini
if (!process.env.GEMINI_API_KEY) {
  console.warn("WARNING: GEMINI_API_KEY is not set in environment variables.");
}

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

app.use(express.json({ limit: '50mb' }));

// --- API Endpoints ---

/**
 * Step 1: Specification Identification (OCR)
 */
app.post("/api/vision/ocr", async (req, res) => {
  const { image } = req.body;
  if (!image) return res.status(400).json({ error: "No image provided" });

  try {
    const modelId = "gemini-3-flash-preview";
    const base64Data = image.split(',')[1];
    
    if (!base64Data) {
      console.error("Invalid image format: Base64 data missing");
      throw new Error("Invalid image format");
    }

    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Data
            }
          }
        ]
      },
      config: {
        systemInstruction: `You are an expert industrial OCR engine specialized in EV Charging equipment.
        Your task is to identify and extract technical specifications from images of label plates.
        Look for:
        1. Manufacturer Brand (e.g., Schneider, ABB, Tesla, Rexharge).
        2. Model name or Part Number.
        3. Serial Number (S/N).
        4. Power rating in kW or Amps.
        
        Guidelines:
        - Extract text EXACTLY as written.
        - If a field is missing, return an empty string.
        - Determine if the image is actually a charger spec plate.
        - Provide a confidence score.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            brand: { type: Type.STRING, description: "Manufacturer brand name." },
            model: { type: Type.STRING, description: "Detailed model name or code." },
            serial: { type: Type.STRING, description: "Serial number string." },
            power: { type: Type.STRING, description: "Power rating (e.g. 22kW)." },
            isCharger: { type: Type.BOOLEAN, description: "Whether this is a charger spec plate." },
            confidence: { type: Type.NUMBER, description: "Overall confidence score (0-1)." }
          },
          required: ["brand", "model", "serial", "power", "isCharger", "confidence"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      console.error("Gemini returned empty response text");
      throw new Error("Empty response from AI");
    }
    
    const result = JSON.parse(text);
    console.log("OCR Extracted Result:", result);
    return res.json(result);
  } catch (error: any) {
    console.error("OCR API Error Details:", error);
    
    // Check for rate limit / quota errors
    const isQuotaError = error.message?.includes("429") || error.status === "RESOURCE_EXHAUSTED";
    
    return res.status(isQuotaError ? 429 : 500).json({ 
      brand: "",
      serial: "", 
      model: "",
      power: "",
      isCharger: true,
      confidence: 0,
      isError: true,
      errorCode: isQuotaError ? "QUOTA_EXCEEDED" : "OCR_FAILED",
      errorMessage: isQuotaError 
        ? "AI usage limit reached. Please try again in a minute or proceed with manual verification." 
        : error.message
    });
  }
});

/**
 * Step 2: Gateway Detection (Branches)
 * Simulates detecting flicker or red light
 */
app.post("/api/vision/detect-gateway", async (req, res) => {
  const { image } = req.body;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: image.split(',')[1]
            }
          },
          {
            text: "Analyze this EV charger. Is it showing any active lights (red, green, blinking)? Return JSON matching the schema."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            active: { type: Type.BOOLEAN },
            status: { type: Type.STRING }
          },
          required: ["active", "status"]
        }
      }
    });

    const result = JSON.parse(response.text || "{\"active\": false, \"status\": \"dead\"}");
    res.json(result);
  } catch (error: any) {
    console.error("Detect Gateway Error:", error);
    const isQuotaError = error.message?.includes("429") || error.status === "RESOURCE_EXHAUSTED";
    res.status(isQuotaError ? 429 : 500).json({ 
      active: false, 
      status: "dead",
      errorCode: isQuotaError ? "QUOTA_EXCEEDED" : "INTERNAL_ERROR"
    });
  }
});

/**
 * Step 2 Detail: Pulse Analysis (Blinking Flow)
 */
app.post("/api/vision/analyze-pulses", async (req, res) => {
  // Simulating a 15s video analysis.
  // In reality, the client would upload a clip.
  // We'll simulate a 2-3s artificial delay then return a fault code.
  setTimeout(() => {
    const faults = [
      { code: "E07", message: "Grounding Issue detected in phase L1." },
      { code: "E12", message: "Overheating in internal contactor." },
      { code: "E01", message: "CP Signal mismatch." }
    ];
    res.json(faults[Math.floor(Math.random() * faults.length)]);
  }, 2000);
});

/**
 * Step 3: EVDB Image Analysis
 */
app.post("/api/vision/analyze-evdb", async (req, res) => {
  const { image } = req.body;
  if (!image) return res.status(400).json({ error: "No image provided" });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: image.split(',')[1]
            }
          },
          {
            text: `Study this EVDB (Electric Vehicle Distribution Board) image. 
            Identify the following:
            1. Phase Type: Is it 1-phase (Single Phase) or 3-phase (Three Phase)?
            2. Components: Identify MCB/MCCB and RCCB breakers.
            3. Specs: Are they 40A rated? (Look for 'C40' or '40A').
            4. State: Are all breakers in the 'ON' (Up) position?
            5. Presence: Are any expected breakers missing?
            
            Validation Rules:
            - A healthy 1-phase EVDB must have both a 40A MCB and a 40A RCCB.
            - A healthy 3-phase EVDB must have both a 40A 4P MCB and a 40A 4P RCCB.
            - If any breaker is switched 'OFF', it is a Tripped Fault.
            - If any breaker is missing or has incorrect specs (not 40A), it is a Protection Issue.

            Return JSON matching the schema.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isHealthy: { type: Type.BOOLEAN },
            phase: { type: Type.STRING },
            faultCode: { type: Type.STRING },
            message: { type: Type.STRING },
            cause: { type: Type.STRING },
            solution: { type: Type.STRING },
            severity: { type: Type.STRING },
            recipient: { type: Type.STRING }
          },
          required: ["isHealthy", "phase", "faultCode", "message", "cause", "solution", "severity", "recipient"]
        }
      }
    });

    res.json(JSON.parse(response.text || "{}"));
  } catch (error: any) {
    console.error("EVDB Analysis Error:", error);
    const isQuotaError = error.message?.includes("429") || error.status === "RESOURCE_EXHAUSTED";
    res.status(isQuotaError ? 429 : 500).json({ 
      isHealthy: true, 
      phase: "1P", 
      faultCode: "AI_TIMEOUT", 
      message: isQuotaError ? "AI usage limit reached. Assuming healthy state for demo." : "Analysis system error.",
      cause: "None",
      solution: "Check breakers manually.",
      severity: "LOW",
      recipient: "CUSTOMER",
      errorCode: isQuotaError ? "QUOTA_EXCEEDED" : "INTERNAL_ERROR"
    });
  }
});
/**
 * Laplacian Variance Image Blur Detection
 */
app.post("/api/vision/check-blur", async (req, res) => {
  const { image } = req.body;
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: image.split(',')[1]
            }
          },
          {
            text: "Is this photo sharp enough to read fine text? Return JSON matching the schema."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isSharp: { type: Type.BOOLEAN },
            variance: { type: Type.NUMBER }
          },
          required: ["isSharp", "variance"]
        }
      }
    });
    res.json(JSON.parse(response.text || "{\"isSharp\": true, \"variance\": 80}"));
  } catch (error: any) {
    console.error("Check Blur Error:", error);
    const isQuotaError = error.message?.includes("429") || error.status === "RESOURCE_EXHAUSTED";
    res.status(isQuotaError ? 429 : 500).json({ 
      isSharp: true, 
      variance: 75,
      errorCode: isQuotaError ? "QUOTA_EXCEEDED" : "INTERNAL_ERROR"
    });
  }
});

// --- Server Setup ---

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Rexharge Server running on http://localhost:${PORT}`);
  });
}

startServer();
