import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { sanitizeFilename } from '@/app/(presentation-generator)/utils/others';

export async function POST(request: Request) {
  try {
    const { filePath } = await request.json();

    // const sanitizedFilePath = sanitizeFilename(filePath);
    const normalizedPath = path.normalize(filePath);
    const allowedBaseDirs = [
      process.env.APP_DATA_DIRECTORY || '/app/user_data',
      process.env.TEMP_DIRECTORY || '/tmp',
      '/app/user_data',
    ];

    const resolvedPath = path.resolve(normalizedPath);

    // Check if file exists before calling realpathSync
    if (!fs.existsSync(resolvedPath)) {
      return NextResponse.json(
        { error: `File not found: ${resolvedPath}` },
        { status: 404 },
      );
    }

    const realResolvedPath = fs.realpathSync(resolvedPath);

    const isPathAllowed = allowedBaseDirs.some((baseDir) => {
      const resolvedBaseDir = fs.realpathSync(path.resolve(baseDir));
      return (
        realResolvedPath.startsWith(resolvedBaseDir + path.sep) ||
        realResolvedPath === resolvedBaseDir
      );
    });

    if (!isPathAllowed) {
      console.error('Unauthorized file access attempt:', resolvedPath);
      return NextResponse.json(
        { error: 'Access denied: File path not allowed' },
        { status: 403 },
      );
    }

    const content = fs.readFileSync(realResolvedPath, 'utf-8');

    return NextResponse.json({ content });
  } catch (error) {
    console.error('Error reading file:', error);
    return NextResponse.json({ error: 'Failed to read file' }, { status: 500 });
  }
}
