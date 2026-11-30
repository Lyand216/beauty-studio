/**
 * QR placeholder — pola deterministik dari kode booking.
 * Demo saja: produksi pakai generator QR nyata / payload QRIS dari PSP.
 */
function hash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) h = (h * 31 + input.charCodeAt(i)) >>> 0;
  return h;
}

const SIZE = 21;

function cellOn(x: number, y: number, seed: string): boolean {
  const finder =
    (x < 7 && y < 7) || (x > SIZE - 8 && y < 7) || (x < 7 && y > SIZE - 8);
  if (finder) {
    const fx = x > SIZE - 8 ? x - 14 : x;
    const fy = y > SIZE - 8 ? y - 14 : y;
    const ring = Math.max(Math.abs(fx - 3), Math.abs(fy - 3));
    return ring === 3 || ring <= 1 || (fx === 3 && fy === 3);
  }
  return hash(`${seed}:${x}:${y}`) % 100 < 42;
}

export function QRPlaceholder({ code }: { code: string }) {
  const cells: string[] = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (cellOn(x, y, code)) cells.push(`${x},${y}`);
    }
  }
  return (
    <svg
      role="img"
      aria-label="Kode QR pembayaran DP (placeholder demo)"
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="size-40 rounded-xl border border-line bg-surface p-2 shadow-2xs"
    >
      <rect width={SIZE} height={SIZE} fill="#FFFFFF" />
      {cells.map((c) => {
        const [x, y] = c.split(",").map(Number);
        return <rect key={c} x={x} y={y} width={1} height={1} fill="#1F191D" />;
      })}
    </svg>
  );
}
