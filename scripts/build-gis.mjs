import fs from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';
import { DOMParser } from '@xmldom/xmldom';

const ROOT = process.cwd();
const kmzPath = path.join(ROOT, 'gis_master', 'master.kmz');
const outPath = path.join(ROOT, 'gis', 'master.geojson');
const KML_GEOMETRY_TAGS = new Set(['Point', 'LineString', 'Polygon', 'MultiGeometry']);

function childrenByTag(node, tag) {
  const all = node?.getElementsByTagName?.(tag) || [];
  return Array.from(all);
}
function directChild(node, tag) {
  for (const c of Array.from(node?.childNodes || [])) {
    if (c.nodeType === 1 && (c.localName === tag || c.nodeName === tag || c.nodeName.endsWith(':' + tag))) return c;
  }
  return null;
}
function text(node, tag) {
  const el = directChild(node, tag) || childrenByTag(node, tag)[0];
  return el?.textContent?.trim() || '';
}
function coordinates(raw) {
  const out = [];
  for (const token of String(raw || '').trim().split(/\s+/)) {
    if (!token) continue;
    const a = token.split(',');
    if (a.length < 2 || a[0] === '' || a[1] === '') throw new Error('Thiếu kinh độ hoặc vĩ độ.');
    const x = Number(a[0]), y = Number(a[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 180 || Math.abs(y) > 90) {
      throw new Error('Kinh độ hoặc vĩ độ không hợp lệ.');
    }
    const z = a.length > 2 && a[2] !== '' ? Number(a[2]) : null;
    out.push(z != null && Number.isFinite(z) ? [x,y,z] : [x,y]);
  }
  return out;
}
function geometry(node) {
  if (!node) return null;
  const tag = node.localName || node.nodeName.split(':').pop();
  if (tag === 'Point') {
    const c = coordinates(text(node, 'coordinates'));
    return c.length ? {type:'Point', coordinates:c[0]} : {type:'Point', coordinates:[]};
  }
  if (tag === 'LineString') return {type:'LineString', coordinates:coordinates(text(node,'coordinates'))};
  if (tag === 'Polygon') {
    const outer = childrenByTag(node,'outerBoundaryIs')[0];
    const outerRing = outer ? childrenByTag(outer,'LinearRing')[0] : null;
    const inner = childrenByTag(node,'innerBoundaryIs');
    return {
      type:'Polygon',
      coordinates:[
        outerRing ? coordinates(text(outerRing,'coordinates')) : [],
        ...inner.map(b => { const r=childrenByTag(b,'LinearRing')[0]; return r ? coordinates(text(r,'coordinates')) : []; })
      ]
    };
  }
  if (tag === 'MultiGeometry') {
    const gs=[];
    for (const c of Array.from(node.childNodes || [])) {
      if (c.nodeType !== 1) continue;
      const ct=c.localName || c.nodeName.split(':').pop();
      if (KML_GEOMETRY_TAGS.has(ct)) {
        const g=geometry(c); if (g) gs.push(g);
      }
    }
    return {type:'GeometryCollection', geometries:gs};
  }
  return null;
}
function validGeometry(geom) {
  if (!geom) return false;
  switch (geom.type) {
    case 'Point':
      return geom.coordinates.length >= 2;
    case 'LineString':
      return geom.coordinates.length >= 2;
    case 'Polygon':
      return geom.coordinates.length > 0 && geom.coordinates.every(ring => ring.length >= 4);
    case 'GeometryCollection':
      return geom.geometries.length > 0 && geom.geometries.every(validGeometry);
    default:
      return false;
  }
}

function styleProps(style) {
  const p={};
  if (!style) return p;
  const line=childrenByTag(style,'LineStyle')[0];
  const poly=childrenByTag(style,'PolyStyle')[0];
  const icon=childrenByTag(style,'IconStyle')[0];
  if (line) {
    const c=text(line,'color'), w=text(line,'width');
    if (c) p.KMLColor=c;
    if (w && Number.isFinite(Number(w))) p.KMLWidth=Number(w);
  }
  if (poly) {
    const c=text(poly,'color'), fill=text(poly,'fill'), outline=text(poly,'outline');
    if (c) p.KMLPolyColor=c;
    if (fill && Number.isFinite(Number(fill))) p.KMLPolyFill=Number(fill);
    if (outline && Number.isFinite(Number(outline))) p.KMLOutline=Number(outline);
  }
  if (icon) {
    const href=childrenByTag(icon,'href')[0]?.textContent?.trim();
    if (href) p.KMLIconHref=href;
  }
  return p;
}

const buf = await fs.readFile(kmzPath);
const zip = await JSZip.loadAsync(buf, { checkCRC32: true });
const kmlName = Object.keys(zip.files).find(n => /\.kml$/i.test(n) && !zip.files[n].dir);
if (!kmlName) throw new Error('Không tìm thấy file KML bên trong master.kmz');
const xml = await zip.files[kmlName].async('string');
const parserErrors = [];
const doc = new DOMParser({
  errorHandler: {
    warning: message => parserErrors.push(message),
    error: message => parserErrors.push(message),
    fatalError: message => parserErrors.push(message)
  }
}).parseFromString(xml, 'text/xml');
if (parserErrors.length || doc.documentElement?.localName !== 'kml') {
  throw new Error('KML không hợp lệ: ' + (parserErrors[0] || 'thiếu phần tử gốc kml.'));
}

const styles = new Map();
for (const s of childrenByTag(doc,'Style')) {
  const id=s.getAttribute('id'); if (id) styles.set('#'+id, styleProps(s));
}
const styleMaps = new Map();
for (const sm of childrenByTag(doc,'StyleMap')) {
  const id=sm.getAttribute('id'); if (!id) continue;
  let normal='';
  for (const pair of childrenByTag(sm,'Pair')) {
    const su=text(pair,'styleUrl');
    if (text(pair,'key')==='normal' && su) { normal=su; break; }
    if (!normal && su) normal=su;
  }
  if (normal) styleMaps.set('#'+id,normal);
}

const placemarks = childrenByTag(doc, 'Placemark');
if (!placemarks.length) throw new Error('KML không chứa Placemark.');
const features = [];
let unlocatedCount = 0;
for (const [index, pm] of placemarks.entries()) {
  const p={};
  const name=text(pm,'name'), desc=text(pm,'description'), styleUrl=text(pm,'styleUrl'), vis=text(pm,'visibility');
  if (name) { p.name=name; p.Name=name; p.NAME=name; }
  if (desc) p.description=desc;
  if (styleUrl) p.styleUrl=styleUrl;
  Object.assign(p, styles.get(styleMaps.get(styleUrl) || styleUrl) || {});
  if (vis) p.visibility=/^\d+$/.test(vis) ? Number(vis) : vis;
  const geometryNode = Array.from(pm.childNodes).find(
    child => child.nodeType === 1 && KML_GEOMETRY_TAGS.has(child.localName)
  );
  const label = `Placemark #${index + 1} (${name || 'không tên'})`;
  if (geometryNode?.localName === 'LineString' && !text(geometryNode, 'coordinates')) {
    // Some source files contain an empty line template with no position to plot.
    unlocatedCount++;
    console.warn(`${label}: LineString không có tọa độ, bỏ qua khi dựng bản đồ.`);
    continue;
  }
  let geom;
  try {
    geom = geometry(geometryNode);
  } catch (error) {
    throw new Error(`${label}: ${error.message}`, { cause: error });
  }
  if (!validGeometry(geom)) throw new Error(`${label}: hình học không hợp lệ.`);
  features.push({ type: 'Feature', properties: p, geometry: geom });
}

if (!features.length) throw new Error('KML không có đối tượng nào có thể hiển thị.');

const output = {
  type: 'FeatureCollection',
  features,
  metadata: {
    source: 'gis_master/master.kmz',
    featureCount: features.length,
    sourcePlacemarkCount: placemarks.length,
    unlocatedCount,
    conversion: 'KML Placemark-preserving converter v13'
  }
};
await fs.mkdir(path.dirname(outPath), { recursive: true });
await fs.writeFile(outPath, JSON.stringify(output));
console.log(`GIS build complete: ${features.length}/${placemarks.length} Placemark features (${unlocatedCount} không có tọa độ) -> ${path.relative(ROOT, outPath)}`);
