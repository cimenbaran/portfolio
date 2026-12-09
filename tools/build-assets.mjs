import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const publicAssets = join(root, 'public/assets');
const rawAssets = join(root, 'artifacts/raw');
const rawDistricts = join(rawAssets, 'districts');
const previewDirectory = join(root, 'art/previews');
const macBlender = '/Applications/Blender.app/Contents/MacOS/Blender';
const blender =
  process.env.MUSEUM_BLENDER ??
  (existsSync(macBlender) ? macBlender : 'blender');
const previews = process.argv.includes('--previews');
const packOnly = process.argv.includes('--pack-only');
const versionsOnly = process.argv.includes('--versions-only');
const transform =
  process.platform === 'win32' ? 'gltf-transform.cmd' : 'gltf-transform';
const districtIds = ['ai', 'graphics', 'software', 'product', 'research'];

function run(command, arguments_) {
  const result = spawnSync(command, arguments_, {
    cwd: root,
    stdio: 'inherit',
  });
  if (result.status !== 0)
    throw (
      result.error ??
      new Error(`${command} exited with status ${result.status}`)
    );
}

function generate(script, parameters) {
  run(blender, [
    '--background',
    '--factory-startup',
    '--python-exit-code',
    '1',
    '--python',
    join(root, 'tools/blender', script + '.py'),
    '--',
    ...parameters,
  ]);
}

async function pack(source, model) {
  const instanced = join(rawAssets, model + '-instances.glb');
  const textures = join(rawAssets, model + '-textures.glb');
  const dataMaps = join(rawAssets, model + '-data-maps.glb');
  const output = join(rawAssets, model + '-meshopt.glb');
  if (model === 'exterior') {
    run(transform, ['join', source, instanced, '--keepNamed', 'false']);
    source = instanced;
  }
  if (model === 'campus-landform') {
    run(transform, ['instance', source, instanced, '--min', '3']);
    source = instanced;
  }
  if (model.startsWith('district-') && model.endsWith('-interior')) {
    run(transform, [
      'etc1s',
      source,
      textures,
      '--slots',
      '{baseColorTexture,emissiveTexture}',
      '--quality',
      '220',
      '--compression',
      '3',
      '--jobs',
      '2',
    ]);
    run(transform, [
      'uastc',
      textures,
      dataMaps,
      '--slots',
      '{normalTexture,metallicRoughnessTexture,occlusionTexture}',
      '--level',
      '3',
      '--rdo',
      'true',
      '--rdo-lambda',
      '0.8',
      '--rdo-multithreading',
      'false',
      '--zstd',
      '9',
      '--jobs',
      '2',
    ]);
  } else {
    run(transform, [
      'webp',
      source,
      textures,
      '--slots',
      '{baseColorTexture,emissiveTexture}',
      '--quality',
      '88',
      '--effort',
      '82',
    ]);
    run(transform, [
      'webp',
      textures,
      dataMaps,
      '--formats',
      'png',
      '--slots',
      '{normalTexture,metallicRoughnessTexture,occlusionTexture}',
      '--lossless',
      'true',
      '--quality',
      '100',
      '--effort',
      '82',
    ]);
  }
  run(transform, [
    'meshopt',
    dataMaps,
    output,
    '--level',
    'high',
    '--quantize-position',
    model === 'exterior' ? '14' : '16',
    '--quantization-volume',
    'scene',
  ]);
  await rename(output, join(publicAssets, model + '.glb'));
}

if (!versionsOnly) {
  await mkdir(rawDistricts, { recursive: true });
  await mkdir(publicAssets, { recursive: true });
  if (!packOnly) {
    generate('exterior', [
      '--output',
      join(rawAssets, 'exterior.glb'),
      '--campus',
      ...(previews
        ? [
            '--previews',
            join(previewDirectory, 'exterior'),
            '--preview-size',
            '1600',
          ]
        : []),
    ]);
    generate('gallery', [
      '--output',
      join(rawAssets, 'gallery.glb'),
      ...(previews
        ? [
            '--preview',
            '--preview-dir',
            previewDirectory,
            '--study',
            join(publicAssets, 'exhibit-poster.jpg'),
          ]
        : []),
    ]);
    for (const group of ['atelier', 'studio']) {
      generate('pavilions_' + group, [
        '--output-dir',
        rawDistricts,
        ...(previews
          ? ['--preview-dir', join(previewDirectory, 'districts')]
          : []),
      ]);
    }
    generate('district_lod', ['--input-dir', rawDistricts]);
    generate('campus', [
      '--output',
      join(rawAssets, 'campus-landform.glb'),
      ...(previews ? ['--preview-dir', join(previewDirectory, 'campus')] : []),
    ]);
  }
  for (const model of ['exterior', 'gallery', 'campus-landform']) {
    await pack(join(rawAssets, model + '.glb'), model);
  }
  for (const district of districtIds) {
    for (const part of ['exterior', 'interior', 'lod']) {
      const model = `district-${district}-${part}`;
      const source = join(rawDistricts, model + '.glb');
      if (packOnly && part === 'lod' && !existsSync(source)) continue;
      await pack(source, model);
    }
  }
  if (previews && !packOnly) {
    run('ffmpeg', [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-i',
      join(previewDirectory, 'campus/campus-overview.jpg'),
      '-vf',
      'scale=1440:-2',
      '-frames:v',
      '1',
      '-q:v',
      '4',
      join(publicAssets, 'museum-poster.jpg'),
    ]);
  }
}
const versions = {};
for (const file of (await readdir(publicAssets, { recursive: true })).sort()) {
  if (!/\.(gif|glb|hdr|jpg|mp3|png|webp)$/.test(file)) continue;
  versions[file.split('\\').join('/')] = createHash('sha256')
    .update(await readFile(join(publicAssets, file)))
    .digest('hex')
    .slice(0, 12);
}
await writeFile(
  join(root, 'src/runtime/asset-versions.json'),
  JSON.stringify(versions, null, 2) + '\n',
);
