import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Preset = {
  key: string;
  frameMax: number; // clamp max width of the centered frame
  sidebar: number;  // sidebar width
  radius: number;   // corner radius
  padding: number;  // inner padding for main pane
  baseFont: number; // body font size
};

/**
 * Chooses layout presets based on the landscape SHORT edge (safe-area aware).
 * Covers current iPad logical sizes:
 *  - 744   (mini 6/7)
 *  - 768   (older 9.7")
 *  - 810   (iPad 9th gen 10.2")
 *  - 820   (iPad 10th / Air 4/5/6 10.9")
 *  - 834   (iPad Pro 11" / 5th–7th gen, Air 6 11" shows ~834/1194 or 820/1180)
 *  - 1024  (iPad Pro 12.9" / Air 13)
 *  - 1032  (iPad Pro 13" 2024+)
 */

const PRESETS: Record<number, Preset> = {
  // mini / compact landscape
  744:  { key: "mini744",  frameMax: 1100, sidebar: 95, radius: 14, padding: 16, baseFont: 16 },
  // legacy 9.7"
  768:  { key: "classic768", frameMax: 1112, sidebar: 100, radius: 14, padding: 16, baseFont: 16 },
  // 10.2" (9th gen)
  810:  { key: "std810",   frameMax: 1140, sidebar: 105, radius: 15, padding: 17, baseFont: 16 },
  // 10.9" Air / 10th gen
  820:  { key: "air820",   frameMax: 1180, sidebar: 110, radius: 16, padding: 18, baseFont: 17 },
  // 11" Pro
  834:  { key: "pro11_834", frameMax: 1200, sidebar: 110, radius: 16, padding: 18, baseFont: 17 },
  // 12.9" / 13" Air (1024 short edge)
  1024: { key: "xl1024",   frameMax: 1280, sidebar: 120, radius: 18, padding: 20, baseFont: 18 },
  // 13" Pro 2024+ (1032 short edge)
  1032: { key: "xl1032",   frameMax: 1300, sidebar: 120, radius: 18, padding: 20, baseFont: 18 },
};

// Known short edges we’ll snap to (in pts). Keep this list in sync with PRESETS.
const KNOWN_SHORTS = Object.keys(PRESETS).map(n => Number(n)).sort((a,b)=>a-b);

// If the device short edge is close to one of the known sizes (±8 pts), snap to it.
const SNAP_TOLERANCE = 8;

function nearestShortEdge(shortSide: number): number {
  // Exact or within tolerance => snap
  let best = KNOWN_SHORTS[0];
  let bestDiff = Math.abs(shortSide - best);
  for (const s of KNOWN_SHORTS) {
    const diff = Math.abs(shortSide - s);
    if (diff < bestDiff) {
      best = s; bestDiff = diff;
    }
  }
  return bestDiff <= SNAP_TOLERANCE ? best : best; // fall back to nearest anyway
}

export function useIPadLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // Safe-area aware available space
  const availW = width - (insets.left + insets.right);
  const availH = height - (insets.top + insets.bottom);

  // Landscape: short side is the height
  const shortSide = Math.min(availW, availH);
  const snapped = nearestShortEdge(Math.round(shortSide));
  const P = PRESETS[snapped] ?? PRESETS[834]; // sensible default

  // Frame fills the height; width is clamped so it won’t look stretched on big iPads.
  const frameWidth = Math.min(availW, P.frameMax);
  const frameHeight = availH;

  return {
    ...P,
    width, height, insets,
    shortSide, snappedShort: snapped,
    frameWidth, frameHeight,
  };
}
