import { GiftRecord, StarMapConfig } from '../types/gift';

export interface ProjectedStar {
  name?: string;
  x: number; // Normalized [-1..1] inside celestial disc
  y: number;
  mag: number; // Visual brightness (smaller = brighter)
  visible: boolean;
}

export interface ProjectedConstellation {
  name: string;
  segments: { x1: number; y1: number; x2: number; y2: number }[];
  labelPos?: { x: number; y: number };
}

interface RawConstellation {
  name: string;
  stars: [number, number, number][]; // [RA hours, Dec deg, magnitude]
  edges: [number, number][];
}

// Authentic J2000 coordinates of iconic Northern & Southern constellations
const CONSTELLATIONS: RawConstellation[] = [
  {
    name: 'ORION',
    stars: [
      [5.92, 7.4, 0.5], // Betelgeuse
      [5.42, 6.35, 1.6], // Bellatrix
      [5.53, -0.3, 2.2], // Mintaka
      [5.6, -1.2, 1.7], // Alnilam
      [5.68, -1.94, 1.7], // Alnitak
      [5.79, -9.67, 2.1], // Saiph
      [5.24, -8.2, 0.1], // Rigel
    ],
    edges: [
      [0, 1],
      [0, 4],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [2, 6],
      [5, 6],
    ],
  },
  {
    name: 'URSA MAJOR',
    stars: [
      [11.06, 61.75, 1.8],
      [11.03, 56.38, 2.3],
      [11.9, 53.69, 2.4],
      [12.26, 57.03, 3.3],
      [12.9, 55.96, 1.8],
      [13.4, 54.93, 2.2],
      [13.79, 49.31, 1.9],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [3, 4],
      [4, 5],
      [5, 6],
    ],
  },
  {
    name: 'CASSIOPEIA',
    stars: [
      [0.15, 59.15, 2.3],
      [0.67, 56.54, 2.2],
      [0.95, 60.72, 2.1],
      [1.43, 60.24, 2.7],
      [1.91, 63.67, 3.4],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    name: 'CYGNUS',
    stars: [
      [20.69, 45.28, 1.2], // Deneb
      [20.37, 40.26, 2.2], // Sadr
      [19.51, 27.96, 3.1], // Albireo
      [19.75, 45.13, 2.9], // Delta
      [20.77, 33.97, 2.5], // Gienah
    ],
    edges: [
      [0, 1],
      [1, 2],
      [3, 1],
      [1, 4],
    ],
  },
  {
    name: 'LEO',
    stars: [
      [10.14, 11.97, 1.4], // Regulus
      [10.33, 19.84, 2.0],
      [10.28, 23.42, 3.4],
      [11.24, 20.52, 2.6],
      [11.82, 14.57, 2.1], // Denebola
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3],
      [3, 4],
      [4, 0],
    ],
  },
  {
    name: 'SCORPIUS',
    stars: [
      [16.49, -26.43, 1.0], // Antares
      [16.01, -22.62, 2.3],
      [16.84, -34.29, 2.3],
      [17.56, -37.1, 1.6],
      [17.62, -42.99, 1.9],
    ],
    edges: [
      [1, 0],
      [0, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    name: 'LYRA',
    stars: [
      [18.62, 38.78, 0.03], // Vega
      [18.83, 33.36, 3.5],
      [18.98, 32.69, 3.2],
      [18.91, 36.9, 4.3],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ],
  },
  {
    name: 'CRUX',
    stars: [
      [12.44, -63.1, 0.8],
      [12.52, -57.11, 1.6],
      [12.79, -59.69, 1.2],
      [12.25, -58.75, 2.8],
    ],
    edges: [
      [0, 1],
      [2, 3],
    ],
  },
];

/** Computes Local Sidereal Time in degrees for a given UTC date and longitude */
export function computeLocalSiderealDegrees(dateIso: string, lngDeg: number): number {
  const date = new Date(dateIso);
  const ts = Number.isNaN(date.getTime()) ? Date.now() : date.getTime();
  const jd = ts / 86400_000 + 2440587.5;
  const d = jd - 2451545.0;
  const gmst = (280.46061837 + 360.98564736629 * d) % 360;
  return (((gmst + lngDeg) % 360) + 360) % 360;
}

function projectEquatorial(
  raHours: number,
  decDeg: number,
  latDeg: number,
  lstDeg: number
): ProjectedStar {
  const raDeg = raHours * 15;
  const haRad = ((lstDeg - raDeg) * Math.PI) / 180;
  const decRad = (decDeg * Math.PI) / 180;
  const latRad = (latDeg * Math.PI) / 180;

  const sinAlt =
    Math.sin(decRad) * Math.sin(latRad) + Math.cos(decRad) * Math.cos(latRad) * Math.cos(haRad);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  const cosAz =
    (Math.sin(decRad) - Math.sin(alt) * Math.sin(latRad)) /
    (Math.cos(alt) * Math.cos(latRad) || 1e-6);
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz)));
  if (Math.sin(haRad) > 0) az = Math.PI * 2 - az;

  // Stereographic-like dome projection (zenith at center, horizon at radius 1)
  const r = (Math.PI / 2 - alt) / (Math.PI / 2);
  const x = r * Math.sin(az);
  const y = -r * Math.cos(az);
  return { x, y, mag: 2.5, visible: alt > 0 };
}

export function computeStarMap(config: StarMapConfig): {
  stars: ProjectedStar[];
  constellations: ProjectedConstellation[];
  lstDeg: number;
} {
  const lstDeg = computeLocalSiderealDegrees(config.dateIso, config.lng);
  const stars: ProjectedStar[] = [];
  const constellations: ProjectedConstellation[] = [];

  // Deterministic celestial background field (320 authentic-feeling stars rotating with LST)
  let seed = 4219;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 360; i++) {
    const ra = nextRand() * 24;
    const dec = Math.asin(2 * nextRand() - 1) * (180 / Math.PI);
    const mag = 1.4 + nextRand() * 3.8;
    const p = projectEquatorial(ra, dec, config.lat, lstDeg);
    if (p.visible && Math.hypot(p.x, p.y) <= 0.98) {
      stars.push({ ...p, mag });
    }
  }

  // Named Constellations
  CONSTELLATIONS.forEach((con) => {
    const projected = con.stars.map(([ra, dec, mag]) => {
      const p = projectEquatorial(ra, dec, config.lat, lstDeg);
      return { ...p, mag };
    });

    const segments: { x1: number; y1: number; x2: number; y2: number }[] = [];
    con.edges.forEach(([aIdx, bIdx]) => {
      const a = projected[aIdx];
      const b = projected[bIdx];
      if (a.visible && b.visible && Math.hypot(a.x, a.y) <= 0.97 && Math.hypot(b.x, b.y) <= 0.97) {
        segments.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      }
    });

    projected.forEach((p) => {
      if (p.visible && Math.hypot(p.x, p.y) <= 0.97) {
        stars.push(p);
      }
    });

    if (segments.length > 0) {
      const first = segments[0];
      constellations.push({
        name: con.name,
        segments,
        labelPos: { x: first.x1, y: first.y1 - 0.05 },
      });
    }
  });

  return { stars, constellations, lstDeg };
}

/** Exports a print-ready high-resolution Star Map Poster PNG (1600 x 2200 px) */
export function downloadStarMapPosterPng(gift: GiftRecord, config: StarMapConfig): void {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 2200;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { stars, constellations } = computeStarMap(config);

  // Deep museum midnight navy background
  const bg = ctx.createLinearGradient(0, 0, 0, 2200);
  bg.addColorStop(0, '#070b1e');
  bg.addColorStop(1, '#0d1026');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1600, 2200);

  // Gold museum border
  ctx.strokeStyle = 'rgba(246, 211, 160, 0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(70, 70, 1460, 2060);

  // Star disc center
  const cx = 800;
  const cy = 880;
  const radius = 580;

  const discGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, radius);
  discGrad.addColorStop(0, '#131d47');
  discGrad.addColorStop(1, '#060917');
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(246, 211, 160, 0.65)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Subtle graticule rings
  ctx.strokeStyle = 'rgba(246, 211, 160, 0.14)';
  ctx.lineWidth = 1.5;
  [0.33, 0.66].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Constellation lines
  ctx.strokeStyle = 'rgba(246, 211, 160, 0.45)';
  ctx.lineWidth = 2;
  constellations.forEach((con) => {
    con.segments.forEach((s) => {
      ctx.beginPath();
      ctx.moveTo(cx + s.x1 * radius, cy + s.y1 * radius);
      ctx.lineTo(cx + s.x2 * radius, cy + s.y2 * radius);
      ctx.stroke();
    });
    if (con.labelPos) {
      ctx.fillStyle = 'rgba(246, 211, 160, 0.72)';
      ctx.font = '500 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(con.name, cx + con.labelPos.x * radius, cy + con.labelPos.y * radius);
    }
  });

  // Stars
  stars.forEach((st) => {
    const px = cx + st.x * radius;
    const py = cy + st.y * radius;
    const size = Math.max(1.4, (4.8 - st.mag) * 1.45);
    ctx.fillStyle = st.mag < 1.5 ? '#fff3d1' : '#ffffff';
    ctx.shadowBlur = st.mag < 2 ? 12 : 4;
    ctx.shadowColor = '#f6d3a0';
    ctx.beginPath();
    ctx.arc(px, py, size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.shadowBlur = 0;

  // Museum Typography Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e8';
  ctx.font = '600 62px Georgia, serif';
  ctx.fillText(gift.title.slice(0, 38), 800, 1680);

  ctx.fillStyle = '#f6d3a0';
  ctx.font = 'italic 36px Georgia, serif';
  ctx.fillText(`${gift.recipientName}  &  ${gift.senderName}`, 800, 1765);

  const dateFmt = new Date(config.dateIso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  ctx.fillStyle = 'rgba(255, 246, 232, 0.78)';
  ctx.font = '500 26px monospace';
  ctx.fillText(
    `${config.locationName.toUpperCase()}  •  ${dateFmt.toUpperCase()}`,
    800,
    1870
  );
  ctx.fillText(
    `${config.lat.toFixed(2)}°N, ${config.lng.toFixed(2)}°E`,
    800,
    1920
  );

  ctx.fillStyle = 'rgba(246, 211, 160, 0.65)';
  ctx.font = '500 20px sans-serif';
  ctx.fillText('LOVE GIFT • ASTRONOMICAL NIGHT SKY ARCHIVE', 800, 2050);

  const link = document.createElement('a');
  link.download = `lovegift-starmap-${gift.slug}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
