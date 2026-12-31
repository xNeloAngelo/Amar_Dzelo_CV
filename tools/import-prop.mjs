import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sub, cross, unit } from '../src/engine/math.js';
import { stride } from '../src/engine/mesh.js';

const destination = new URL('../src/engine/prop.generated.js', import.meta.url);
const save = (data) => writeFileSync(destination, 'export default ' + JSON.stringify(data) + '\n');

export function checkModel(bytes)
{
    if (
        bytes.length < 20 ||
        bytes.toString('ascii', 0, 4) !== 'glTF' ||
        bytes.readUInt32LE(4) !== 2 ||
        bytes.readUInt32LE(8) !== bytes.length ||
        bytes.toString('ascii', 16, 20) !== 'JSON'
    )
    {
        throw Error('Expected GLB 2.0');
    }

    const doc = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
    const primitives = doc.meshes?.flatMap((mesh) => mesh.primitives);

    if (!primitives?.length)
    {
        throw Error('No geometry in GLB');
    }

    const compressed = (index) =>
    {
        const view = doc.bufferViews?.[doc.accessors?.[index]?.bufferView];

        return view?.extensions?.EXT_meshopt_compression?.byteLength > 0;
    };

    for (const p of primitives)
    {
        const draco = p.extensions?.KHR_draco_mesh_compression;

        if (
            draco?.attributes?.POSITION != null &&
            doc.bufferViews?.[draco.bufferView]?.byteLength > 0
        )
        {
            continue;
        }

        if (!compressed(p.attributes?.POSITION) || (p.indices != null && !compressed(p.indices)))
        {
            throw Error('Compress each GLB primitive with Meshopt or Draco');
        }
    }

    for (const image of doc.images || [])
    {
        if (image.mimeType !== 'image/ktx2' || image.bufferView == null)
        {
            throw Error('Use embedded KTX2 textures');
        }
    }

    return doc;
}

export function checkTexture(data)
{
    const b = Buffer.from(data);
    const dfd = b.length >= 80 ? b.readUInt32LE(48) : 0;

    if (
        !b.subarray(0, 12).equals(Buffer.from('ab4b5458203230bb0d0a1a0a', 'hex')) ||
        dfd < 80 ||
        b.readUInt32LE(12) !== 0 ||
        ![163, 166].includes(b[dfd + 12])
    )
    {
        throw Error('Use a KTX2/Basis ETC1S or UASTC texture');
    }

    const width = b.readUInt32LE(20);
    const height = b.readUInt32LE(24);

    if (!width || !height || Math.max(width, height) > 1024)
    {
        throw Error('Prop texture limit is 1024 px');
    }
}

function png(bytes)
{
    if (bytes[0] === 137 && bytes[1] === 80)
    {
        return bytes;
    }

    if (bytes[0] !== 171 || bytes[1] !== 75 || bytes[5] !== 50)
    {
        throw Error('Expected PNG or KTX2/Basis base color');
    }

    const tmp = mkdtempSync(join(tmpdir(), 'vault-ktx-'));

    try
    {
        const input = join(tmp, 'color.ktx2');
        const output = join(tmp, 'color.png');

        writeFileSync(input, bytes);
        execFileSync('ktx', ['extract', '--transcode', 'rgba8', input, output], { stdio: 'inherit' });

        return readFileSync(output);
    }
    finally
    {
        rmSync(tmp, { recursive: true, force: true });
    }
}

function point(m, [x, y, z])
{
    return [0, 1, 2].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
}

export function bake(scene, override)
{
    const data = [];
    let baseImage = override;
    let source = null;

    scene.traverse((node) =>
    {
        const mesh = node.getMesh();

        if (!mesh)
        {
            return;
        }

        if (node.getSkin())
        {
            throw Error('Skinning is not supported');
        }

        for (const prim of mesh.listPrimitives())
        {
            const mat = prim.getMaterial();
            const indices = prim.getIndices();
            const pos = prim.getAttribute('POSITION');

            if (prim.getMode() !== 4 || !pos || (mat && mat.getAlphaMode() !== 'OPAQUE'))
            {
                throw Error('Expected opaque triangles');
            }

            const image = mat?.getBaseColorTexture();

            if (!override && image)
            {
                if (source && source !== image)
                {
                    throw Error('Pack base colors into one atlas');
                }

                source = image;
                baseImage = image.getImage();

                if (!baseImage)
                {
                    throw Error('Missing embedded base color');
                }
            }

            const textured = !!(override || image);
            const uv = prim.getAttribute('TEXCOORD_0');

            if (textured && !uv)
            {
                throw Error('Textured prop needs TEXCOORD_0');
            }

            const rgb = (mat?.getBaseColorFactor() || [1, 1, 1]).slice(0, 3).map(Math.sqrt);
            const finish = [mat?.getRoughnessFactor() ?? 0.52, mat?.getMetallicFactor() ?? 0.1];
            const count = indices?.getCount() ?? pos.getCount();
            const matrix = node.getWorldMatrix();

            if (count % 3 || count + data.length / stride > 30000)
            {
                throw Error('Expected at most 10,000 triangles');
            }

            for (let i = 0; i < count; i += 3)
            {
                const ids = [i, i + 1, i + 2].map((j) => (indices ? indices.getScalar(j) : j));
                const points = ids.map((j) => point(matrix, pos.getElement(j, [])));
                const normal = unit(cross(sub(points[1], points[0]), sub(points[2], points[0])));

                if (!normal.some(Boolean))
                {
                    continue;
                }

                for (let k = 0; k < 3; k++)
                {
                    const st = textured ? uv.getElement(ids[k], []) : finish;

                    if (textured && st.some((n) => n < 0 || n > 1))
                    {
                        throw Error('Use normalized, non-repeating UVs');
                    }

                    data.push(...points[k], ...normal, ...rgb, 0, ...st, textured ? 6 : 0, 0);
                }
            }
        }
    });

    const vertices = new Float32Array(data);

    if (!vertices.length || !vertices.every(Number.isFinite))
    {
        throw Error('Missing or invalid geometry');
    }

    return {
        mesh: Buffer.from(vertices.buffer).toString('base64'),
        image: baseImage
            ? 'data:image/png;base64,' + Buffer.from(png(baseImage)).toString('base64')
            : null,
    };
}

async function run(input, texture)
{
    if (input === '--reset')
    {
        return save(null);
    }

    if (!input?.toLowerCase().endsWith('.glb'))
    {
        throw Error('Use npm run import:prop -- prop.glb [color.ktx2]');
    }

    checkModel(readFileSync(input));
    const override = texture ? readFileSync(texture) : null;

    if (override)
    {
        checkTexture(override);
    }

    const { NodeIO } = await import('@gltf-transform/core');
    const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
    const { MeshoptDecoder } = await import('meshoptimizer');
    const { default: draco } = await import('draco3dgltf');

    await MeshoptDecoder.ready;

    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
        'meshopt.decoder': MeshoptDecoder,
        'draco3d.decoder': await draco.createDecoderModule(),
    });

    const root = (await io.read(input)).getRoot();

    for (const texture of root.listTextures())
    {
        checkTexture(texture.getImage());
    }

    save(bake(root.getDefaultScene() || root.listScenes()[0], override));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
{
    await run(...process.argv.slice(2));
}
