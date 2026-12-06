import { NextResponse } from 'next/server';
import { convertImage, ALLOWED, baseName, MAX_FILE_SIZE } from '../../../lib/convert';

export const runtime = 'nodejs';

export async function POST(request) {
  const form = await request.formData();
  const file = form.get('file');
  const format = String(form.get('format') || '').toLowerCase();

  if (!file || typeof file.arrayBuffer !== 'function') {
    return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
  }
  if (!file.type.startsWith('image/')) {
    return NextResponse.json({ error: 'Only image files are allowed.' }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: 'File is larger than 69 MB.' }, { status: 400 });
  }
  if (!ALLOWED.has(format)) {
    return NextResponse.json({ error: 'Unsupported output format.' }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await convertImage(buffer, format);
    const name = `${baseName(file.name)}.${result.ext}`;

    return new Response(result.data, {
      headers: {
        'Content-Type': result.mime,
        'Content-Disposition': `attachment; filename="${name}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      },
    });
  } catch (err) {
    console.error('Conversion failed:', err);
    return NextResponse.json({ error: 'Could not convert this image. Try another file.' }, { status: 422 });
  }
}
