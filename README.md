# Evangel Converter (Next.js)

Convert images to PDF, PNG, JPEG, JPG, WORD, WEBP, GIF, PPTX and PPT, with the Evangel AI chatbot.

## Run locally

```bash
npm install
cp .env.example .env.local   # then put your Groq key in .env.local
npm run dev
```

Open http://localhost:3000

## Notes

- The Groq key is read only on the server from `.env.local`. It is never sent to the browser and is ignored by Git.
- Upload limit: 69 MB per file.
- PPT output is a `.pptx` file, because the legacy binary `.ppt` format is not supported by these libraries.
- GIF output is a single frame.
