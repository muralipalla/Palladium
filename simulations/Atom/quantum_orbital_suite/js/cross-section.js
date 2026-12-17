import {psiValue} from './orbital-math.js';

// Horizontal, vertical and perpendicular physical axes, in that order.
export const planes = {
  xy: {axes: [0, 1, 2], isNode: (l, m) => (l + Math.abs(m)) % 2 === 1},
  yz: {axes: [1, 2, 0], isNode: (l, m) => m > 0 ? m % 2 === 1 : m < 0 && m % 2 === 0},
  zx: {axes: [2, 0, 1], isNode: (l, m) => m < 0}
};

export function sampleSection(profile, name, divisions, extent) {
  const {n, l, m, contourDensity} = profile;
  const plane = planes[name], [horizontal, vertical] = plane.axes;
  const size = divisions + 1, values = new Float32Array(size * size);
  const nodal = plane.isNode(l, m);
  // Exact reflection symmetry also prevents roundoff from lighting a nodal plane.
  if (!nodal) {
    const point = [0, 0, 0];
    for (let row = 0; row < size; row++) {
      point[vertical] = extent * (1 - 2 * row / divisions);
      for (let col = 0; col < size; col++) {
        point[horizontal] = extent * (2 * col / divisions - 1);
        const [x, y, z] = point, r = Math.hypot(x, y, z);
        values[row * size + col] = psiValue(n, l, m, r, r ? Math.acos(z / r) : 0, Math.atan2(y, x));
      }
    }
  }
  return {name, size, extent, nodal, values, contourDensity};
}

function densityImage(section) {
  const {size, values, contourDensity} = section;
  const raster = document.createElement('canvas');
  raster.width = raster.height = size;
  const ctx = raster.getContext('2d'), image = ctx.createImageData(size, size);
  for (let i = 0; i < values.length; i++) {
    const amplitude = values[i], density = amplitude * amplitude;
    // One monotone exposure for every plane of this orbital, including its tails.
    const brightness = Math.sqrt(density / (density + 5 * contourDensity));
    image.data[4*i] = brightness * (amplitude >= 0 ? 65 : 255);
    image.data[4*i+1] = brightness * (amplitude >= 0 ? 186 : 147);
    image.data[4*i+2] = brightness * (amplitude >= 0 ? 255 : 58);
    image.data[4*i+3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return raster;
}

export function drawSection(canvas, section, showAxes) {
  const width = canvas.clientWidth;
  if (!width) return;
  const pixels = Math.round(width * Math.min(2, window.devicePixelRatio || 1));
  if (canvas.width !== pixels || canvas.height !== pixels) canvas.width = canvas.height = pixels;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(pixels/width, 0, 0, pixels/width, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, width);
  const left = showAxes ? 38 : 6, top = showAxes ? 20 : 6;
  const side = width - left - (showAxes ? 15 : 6), bottom = top + side;
  section.raster ??= densityImage(section);
  ctx.drawImage(section.raster, .5, .5, section.size-1, section.size-1, left, top, side, side);
  if (!showAxes) return;

  const [horizontal, vertical] = planes[section.name].axes;
  ctx.strokeStyle = '#859db2';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(left, top); ctx.lineTo(left, bottom); ctx.lineTo(left+side, bottom);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#cfdeeb';
  const edge = Number(section.extent.toPrecision(3));
  for (const fraction of [0, .5, 1]) {
    const pos = side * fraction;
    const value = String((2*fraction-1)*edge).replace('-', '−');
    ctx.moveTo(left+pos, bottom); ctx.lineTo(left+pos, bottom+4);
    ctx.textAlign = fraction === 1 ? 'right' : 'center';
    ctx.fillText(value, left+pos, bottom+15);
    ctx.moveTo(left, bottom-pos); ctx.lineTo(left-4, bottom-pos);
    ctx.textAlign = 'right'; ctx.fillText(value, left-6, bottom-pos+3);
  }
  ctx.stroke();
  ctx.fillStyle = '#eef7ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.fillText('xyz'[vertical] + ' (a₀)', left, top-6);
  ctx.textAlign = 'center'; ctx.fillText('xyz'[horizontal] + ' (a₀)', left+side/2, bottom+29);
}
