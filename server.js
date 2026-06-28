const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const MODEL = 'phi3:mini';
const OLLAMA_URL = 'http://localhost:11434/api/chat';

async function callOllama(messages) {
  try {
    const res = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        messages: messages,
        stream: false,
        options: { temperature: 0.1 }
      })
    });

    if (!res.ok) throw new Error(`Ollama error: ${res.status}`);
    const data = await res.json();
    return data.message.content;
  } catch (error) {
    console.error('Ollama Error:', error.message);
    throw error;
  }
}

// تحليل الكود
app.post('/analyze', async (req, res) => {
  const { code, language = 'python' } = req.body;

  if (!code || code.length < 10) {
    return res.status(400).json({ error: 'الكود قصير جداً' });
  }

  try {
    const prompt = `أنت خبير أمن سيبراني. حلل الكود التالي وابحث عن ثغرات. رد بـ JSON فقط:
{
  "securityScore": 0-100,
  "summary": "ملخص",
  "vulnerabilities": [
    {
      "id": "VULN-001",
      "title": "اسم الثغرة",
      "severity": "critical|high|medium|low",
      "line": 5,
      "description": "شرح",
      "codeSnippet": "الكود",
      "fix": "الكود المصلح",
      "explanation": "شرح"
    }
  ]
}

الكود:
${code}`;

    const responseText = await callOllama([
      { role: 'system', content: 'رد دايماً بـ JSON صالح.' },
      { role: 'user', content: prompt }
    ]);

    let result;
    try {
      result = JSON.parse(responseText);
    } catch {
      result = {
        securityScore: 50,
        summary: "تم التحليل",
        vulnerabilities: []
      };
    }

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Ollama error: ' + error.message });
  }
});

const PORT = process.env.PORT || 7860;
app.listen(PORT, () => {
    console.log(`💻 Server running on port ${PORT}`);
    console.log(`Model connected externally`);
});