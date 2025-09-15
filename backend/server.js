// require("dotenv").config();  // loads the .env file

// const express = require("express");
// const bodyParser = require("body-parser");
// const cors = require("cors");
// const fs = require("fs");
// const path = require("path");
// const { exec } = require("child_process");
// const ytdlp = require("yt-dlp-exec");
// const OpenAI = require("openai");  // ✅ keep only this one

// const app = express();
// app.use(cors());
// app.use(bodyParser.json());

// // ✅ create client only once
// const openai = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY,
// });

// // 🎯 Endpoint to process podcast
// app.post("/summarize", async (req, res) => {
//   const { podcastUrl, summaryType } = req.body;

//   if (!podcastUrl) {
//     return res.status(400).json({ error: "Podcast URL is required" });
//   }

//   try {
//     // 1. Download audio with yt-dlp
//     const outputFile = path.join(__dirname, "audio.mp3");
//     await ytdlp(podcastUrl, {
//       extractAudio: true,
//       audioFormat: "mp3",
//       output: outputFile,
//     });

//     // 2. Send to Whisper for transcription
//     const transcriptResponse = await openai.audio.transcriptions.create({
//       file: fs.createReadStream(outputFile),
//       model: "whisper-1",
//     });
//     const transcript = transcriptResponse.text;

//     // 3. Summarize with GPT
//     const prompt = `
//       You are a podcast summarizer. Summarize this transcript as a ${summaryType}.
//       Transcript:
//       ${transcript}
//     `;
//     const summaryResponse = await openai.chat.completions.create({
//       model: "gpt-4o-mini",
//       messages: [{ role: "user", content: prompt }],
//     });
//     const summary = summaryResponse.choices[0].message.content;

//     // 4. Send results back
//     res.json({ transcript, summary });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ error: "Failed to process podcast." });
//   }
// });

// const PORT = 5000;
// app.listen(PORT, () => console.log(`Server running on port ${PORT}`));



require("dotenv").config();  // loads the .env file

const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");
const ytdlp = require("yt-dlp-exec");
const OpenAI = require("openai");  // only this one

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Create OpenAI client once
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// 🎯 Endpoint to process podcast
app.post("/summarize", async (req, res) => {
  const { podcastUrl, summaryType } = req.body;

  if (!podcastUrl) {
    return res.status(400).json({ error: "Podcast URL is required" });
  }

  try {
    // 1. Download audio with yt-dlp
    const outputFile = path.join(__dirname, "audio.mp3");
    await ytdlp(podcastUrl, {
      extractAudio: true,
      audioFormat: "mp3",
      output: outputFile,
    });

    // 2. Send to Whisper for transcription
    const transcriptResponse = await openai.audio.transcriptions.create({
      file: fs.createReadStream(outputFile),
      model: "whisper-1",
    });
    const transcript = transcriptResponse.text;

    // 3. Summarize with GPT
    const prompt = `
      You are a podcast summarizer. Summarize this transcript as a ${summaryType}.
      Transcript:
      ${transcript}
    `;
    const summaryResponse = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
    });
    const summary = summaryResponse.choices[0].message.content;

    // 4. Send results back
    res.json({ transcript, summary });

  } catch (error) {
    console.error("❌ Error in /summarize:", error);

    // Graceful handling for quota exceeded
    if (error.code === "insufficient_quota" || error.status === 429) {
      return res
        .status(402) // Payment Required
        .json({ error: "API quota exceeded. Please upgrade your OpenAI plan or try again later." });
    }

    // Catch all other errors
    res.status(500).json({ error: "Failed to process podcast. Please try again later." });
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
