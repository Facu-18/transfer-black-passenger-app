/**
 * Estado del arrastre sobre la barra de pestanas de iOS (la "lupa" de vidrio
 * que sigue al dedo). Sin React ni React Native, para poder probarlo solo:
 * la barra le pasa los toques y reacciona a los callbacks.
 *
 * Pasar por encima de una pestana nunca navega: solo soltar elige.
 */
export interface TabLensCallbacks {
  /** Posicion izquierda de la lupa dentro de la barra, en px. */
  onOffset: (x: number) => void;
  /** Pestana bajo el dedo; `null` al terminar el arrastre. */
  onHover: (index: number | null) => void;
  /** La lupa se levanta (arrastre activo) o se apoya. */
  onLift: (active: boolean) => void;
  /** Pestana donde se apoya el indicador al terminar. */
  onSettle: (index: number) => void;
  /** Pide navegar; `false` si el navegador lo impidio. */
  onSelect: (index: number) => boolean;
}

export interface TabLensLayout {
  index: number;
  count: number;
  width: number;
}

export interface TabLens {
  sync: (layout: TabLensLayout) => void;
  anchor: (index: number, localX: number, pageX: number) => void;
  shouldCapture: (dx: number, dy: number) => boolean;
  begin: (pageX: number) => void;
  move: (pageX: number) => void;
  release: () => void;
  cancel: () => void;
}

const CAPTURE_DISTANCE = 8;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function createTabLens(callbacks: TabLensCallbacks): TabLens {
  let layout: TabLensLayout = { index: 0, count: 0, width: 0 };
  // Diferencia entre la x del dedo en pantalla y su x dentro de la barra.
  let origin: number | null = null;
  let dragging = false;
  let hover: number | null = null;

  const cell = () => (layout.count > 0 ? layout.width / layout.count : 0);

  const finish = (commit: boolean) => {
    const target = hover;
    const wasDragging = dragging;
    origin = null;
    dragging = false;
    hover = null;
    if (!wasDragging) return;
    let settled = layout.index;
    if (commit && target !== null && target !== layout.index && callbacks.onSelect(target)) {
      settled = target;
    }
    callbacks.onHover(null);
    callbacks.onLift(false);
    callbacks.onSettle(settled);
  };

  return {
    sync(next) {
      const changed = next.index !== layout.index || next.count !== layout.count || next.width !== layout.width;
      layout = next;
      if (changed) finish(false);
    },

    anchor(index, localX, pageX) {
      origin = index * cell() + localX - pageX;
    },

    shouldCapture(dx, dy) {
      return origin !== null && Math.abs(dx) > CAPTURE_DISTANCE && Math.abs(dx) > Math.abs(dy);
    },

    // `pageX` del inicio del gesto: la lupa recien se mueve con el primer `move`.
    begin(_pageX) {
      if (origin === null || dragging) return;
      dragging = true;
      callbacks.onLift(true);
    },

    move(pageX) {
      if (!dragging || origin === null) return;
      const size = cell();
      if (size <= 0) return;
      const x = origin + pageX;
      callbacks.onOffset(clamp(x - size / 2, 0, layout.width - size));
      const next = clamp(Math.floor(x / size), 0, layout.count - 1);
      if (next !== hover) {
        hover = next;
        callbacks.onHover(next);
      }
    },

    release() {
      finish(true);
    },

    cancel() {
      finish(false);
    },
  };
}
