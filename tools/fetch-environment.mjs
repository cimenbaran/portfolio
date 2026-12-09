import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = 'https://dl.polyhaven.org/file/ph-assets/HDRIs';
const macBlender = '/Applications/Blender.app/Contents/MacOS/Blender';
const blender =
  process.env.MUSEUM_BLENDER ??
  (existsSync(macBlender) ? macBlender : 'blender');
const hdrScript = fileURLToPath(
  new URL('./blender/environment.py', import.meta.url),
);
const output = fileURLToPath(new URL('../public/assets/', import.meta.url));
const temporaryDirectory = await mkdtemp(join(tmpdir(), 'museum-environment-'));

async function download(path, md5, destination) {
  const response = await fetch(`${source}/${path}`);
  if (!response.ok)
    throw new Error(`Environment download failed (${response.status})`);
  const data = Buffer.from(await response.arrayBuffer());
  if (createHash('md5').update(data).digest('hex') !== md5) {
    throw new Error(`Poly Haven checksum mismatch for ${path}`);
  }
  await writeFile(destination, data);
}

function encodeJpeg(input, file, filter) {
  const result = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-i',
      input,
      '-vf',
      filter,
      '-frames:v',
      '1',
      '-q:v',
      '6',
      join(output, file),
    ],
    { stdio: 'inherit' },
  );
  if (result.status !== 0)
    throw result.error ?? new Error(`FFmpeg could not encode ${file}`);
}

try {
  await mkdir(output, { recursive: true });
  const photograph = join(temporaryDirectory, 'glasshouse-sunset.jpg');
  const originalHdr = join(temporaryDirectory, 'glasshouse-1k.hdr');
  const valley = join(temporaryDirectory, 'kiara-9-dusk.jpg');
  await Promise.all([
    download(
      'extra/Tonemapped%20JPG/kiara_9_dusk.jpg',
      '2b4ca2a7033b15231042a7b710d17c5c',
      valley,
    ),
    download(
      'extra/Tonemapped%20JPG/glasshouse_sunset.jpg',
      '2b0726c9cc817fc52dd64e8b80e626f6',
      photograph,
    ),
    download(
      'hdr/1k/glasshouse_sunset_1k.hdr',
      '9ed819b51c8a095c35e99c9c4e6c3fa1',
      originalHdr,
    ),
  ]);
  const resizeHdr = spawnSync(
    blender,
    [
      '--background',
      '--factory-startup',
      '--python-exit-code',
      '1',
      '--python',
      hdrScript,
      '--',
      originalHdr,
      join(output, 'glasshouse-sunset.hdr'),
    ],
    { stdio: 'inherit' },
  );
  if (resizeHdr.status !== 0)
    throw (
      resizeHdr.error ?? new Error('Blender could not downsample the HDR image')
    );
  encodeJpeg(
    photograph,
    'glasshouse-sky.jpg',
    'scale=2816:1408,crop=2816:704:0:0',
  );
  encodeJpeg(
    valley,
    'kiara-dusk-ridgeline.jpg',
    'crop=iw:902:0:1596,scale=2816:310',
  );
} finally {
  await rm(temporaryDirectory, { recursive: true, force: true });
}
