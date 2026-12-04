/**
 * Builds resources/file-worksets.ttf, the icon font behind `$(file-worksets)` and
 * `$(file-worksets-auto-add-edited)` (see `contributes.icons` in package.json), from the SVGs in design/.
 *
 *   npm run build:icons                 build the font
 *   npm run build:icons -- --svg <dir>  also write the flattened glyph SVGs there, for checking
 *
 * Fonts only hold plain filled shapes, so each SVG is flattened first: its paths are united, and a
 * path with `mask="url(#id)"` loses the mask's black shapes (grown by half their stroke width, round
 * joins), like a browser draws it. Only that simple mask form is supported.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

let require = createRequire(import.meta.url);
let paper = require('paper/dist/paper-core.js');
let svg2ttf = require('svg2ttf');

/** Code points are part of package.json (`fontCharacter`), so keep them stable. */
const GLYPHS = [
	{ name: 'file-worksets', unicode: '\uE001', file: 'design/worksets.svg' },
	{ name: 'auto-add-edited', unicode: '\uE002', file: 'design/auto-add-edited.svg' },
];
const OUTPUT = 'resources/file-worksets.ttf';
/** Glyphs are scaled to fill the em square: the font size is the icon size. */
const EM = 1000;

paper.setup(new paper.Size(16, 16));

/** Parses path data as a filled shape with consistent winding, which paper.js's boolean operations need. */
function shapeOf(pathData) {
	return pathData instanceof paper.PathItem ? pathData.reorient(true, true) : new paper.CompoundPath(pathData).reorient(true, true);
}

function attr(tag, name) {
	return new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
}

/**
 * A shape grown by `radius` with round joins, like a stroke around it: each outline's edges moved out,
 * joined by arcs. Built as one path, since paper.js's boolean operations go wrong on shapes that share edges.
 */
function grow(shape, radius) {
	let flat = shape.clone();
	flat.flatten(0.05);
	let result;
	for (let path of flat.children ?? [flat]) {
		let points = path.segments.map((segment) => segment.point).filter((point, index, all) => !point.equals(all[(index + 1) % all.length]));
		let normal = (from, to) => to.subtract(from).normalize(radius).rotate(90);
		let middle = points[0].add(points[1]).divide(2);
		let sign = path.contains(middle.add(normal(points[0], points[1]).multiply(0.01))) ? -1 : 1;
		let outline = new paper.Path({ closed: true });
		points.forEach((point, index) => {
			let before = normal(points[(index + points.length - 1) % points.length], point).multiply(sign);
			let after = normal(point, points[(index + 1) % points.length]).multiply(sign);
			outline.add(point.add(before));
			outline.arcTo(point.add(before.add(after).normalize(radius)), point.add(after));
		});
		// Concave corners make small loops; resolving them keeps the outer outline.
		let grown = shapeOf(outline.resolveCrossings());
		result = result ? result.unite(grown) : grown;
	}
	return result;
}

/** The SVG's filled area as one shape, with masks applied. */
function flatten(svg) {
	let masks = new Map();
	for (let [, id, content] of svg.matchAll(/<mask\s+id="([^"]+)"[^>]*>([\s\S]*?)<\/mask>/g)) {
		let cut;
		for (let [tag] of content.matchAll(/<path\b[^>]*>/g)) {
			if (attr(tag, 'fill') !== 'black') {
				continue;
			}
			let shape = shapeOf(attr(tag, 'd'));
			let stroke = attr(tag, 'stroke') === 'black' ? Number(attr(tag, 'stroke-width') ?? 1) : 0;
			shape = stroke ? grow(shape, stroke / 2) : shape;
			cut = cut ? cut.unite(shape) : shape;
		}
		masks.set(id, cut);
	}
	let body = svg.replace(/<mask[\s\S]*?<\/mask>/g, '');
	let result;
	for (let [tag] of body.matchAll(/<path\b[^>]*>/g)) {
		let shape = shapeOf(attr(tag, 'd'));
		let maskId = /url\(#([^)]+)\)/.exec(attr(tag, 'mask') ?? '')?.[1];
		let cut = maskId ? masks.get(maskId) : undefined;
		shape = cut ? shape.subtract(cut) : shape;
		result = result ? result.unite(shape) : shape;
	}
	return result;
}

let previewDir = process.argv.includes('--svg') ? process.argv[process.argv.indexOf('--svg') + 1] : undefined;
let glyphs = GLYPHS.map((glyph) => {
	let svg = readFileSync(glyph.file, 'utf8');
	let viewBox = attr(/<svg\b[^>]*>/.exec(svg)[0], 'viewBox');
	let [x, y, width, height] = viewBox.split(/[\s,]+/).map(Number);
	let shape = flatten(svg);
	if (previewDir) {
		mkdirSync(previewDir, { recursive: true });
		writeFileSync(join(previewDir, `${glyph.name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}"><path d="${shape.pathData}"/></svg>`);
	}
	// SVG fonts have y pointing up, with the baseline at the bottom of the em square.
	let scale = EM / height;
	shape.transform(new paper.Matrix(scale, 0, 0, -scale, -x * scale, EM + y * scale));
	let codePoint = glyph.unicode.codePointAt(0).toString(16);
	return `<glyph glyph-name="${glyph.name}" unicode="&#x${codePoint};" horiz-adv-x="${Math.round(width * scale)}" d="${shape.pathData}"/>`;
});
let svgFont = `<svg xmlns="http://www.w3.org/2000/svg"><defs><font id="file-worksets" horiz-adv-x="${EM}">
<font-face font-family="file-worksets" units-per-em="${EM}" ascent="${EM}" descent="0"/>
<missing-glyph horiz-adv-x="0"/>
${glyphs.join('\n')}
</font></defs></svg>`;
writeFileSync(OUTPUT, svg2ttf(svgFont, {}).buffer);
console.log(`Wrote ${OUTPUT}: ${GLYPHS.map((g) => `${g.name} U+${g.unicode.codePointAt(0).toString(16).toUpperCase()}`).join(', ')}`);

