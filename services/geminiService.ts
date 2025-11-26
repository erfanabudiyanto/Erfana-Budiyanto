import { GoogleGenAI } from "@google/genai";
import { Subject, AttendanceStatus } from "../types";

// Note: In a real production app, never expose keys on client side. 
// For this demo structure, we use process.env or assume the user has configured it.
const apiKey = process.env.API_KEY || ''; 

const ai = new GoogleGenAI({ apiKey });

export const generateDailyNote = async (
  studentName: string,
  attendance: AttendanceStatus,
  subjects: Subject[]
): Promise<string> => {
  if (!apiKey) {
    return "API Key belum diset. Harap masukkan catatan secara manual.";
  }

  try {
    const subjectList = subjects.map(s => `${s.name} (${s.topic})`).join(", ");
    
    const prompt = `
      Bertindak sebagai guru kelas 6 SD yang ramah dan profesional.
      Buatkan catatan harian singkat (maksimal 2 kalimat) untuk siswa bernama ${studentName}.
      
      Data hari ini:
      - Status: ${attendance}
      - Pelajaran: ${subjectList || "Tidak ada data pelajaran khusus"}
      
      Jika hadir, berikan semangat belajar terkait materi tersebut.
      Jika sakit/izin, berikan doa kesembuhan atau harapan baik.
      Jika alpha, ingatkan pentingnya kehadiran dengan sopan.
      
      Gunakan Bahasa Indonesia yang baik dan sopan. Jangan gunakan markdown.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text.trim();
  } catch (error) {
    console.error("Error generating note:", error);
    return "Terjadi kesalahan saat membuat catatan otomatis.";
  }
};