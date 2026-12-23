"use client";

/** Takes a plain background off a logo, inside the browser. Only colour that reaches the edge goes, so white inside the logo stays. */
export async function removeLogoBackground(picture: Blob): Promise<File> {
  const image = await createImageBitmap(picture);
  const w = image.width;
  const h = image.height;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser can't prepare pictures.");
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, w, h);
  const d = pixels.data;

  const corners = [0, w - 1, (h - 1) * w, h * w - 1].map((p) => p * 4);
  if (corners.filter((i) => d[i + 3] < 20).length >= 3) throw new Error("This logo already has no background.");
  const back = [0, 1, 2].map((c) => corners.map((i) => d[i + c]).sort((a, b) => a - b)[1]);
  const far = (i: number) => Math.hypot(d[i] - back[0], d[i + 1] - back[1], d[i + 2] - back[2]);
  if (corners.filter((i) => far(i) <= 40).length < 3) throw new Error("This only works on a logo with one plain background colour.");

  const NEAR = 36;
  const EDGE = 90;
  const seen = new Uint8Array(w * h);
  const queue: number[] = [];
  const visit = (p: number) => {
    if (seen[p]) return;
    seen[p] = 1;
    if (d[p * 4 + 3] < 20 || far(p * 4) <= NEAR) queue.push(p);
    // The soft rim between the logo and its background fades out instead of leaving a halo.
    else if (far(p * 4) < EDGE) d[p * 4 + 3] = Math.round(((far(p * 4) - NEAR) / (EDGE - NEAR)) * d[p * 4 + 3]);
  };
  for (let x = 0; x < w; x++) {
    visit(x);
    visit((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    visit(y * w);
    visit(y * w + w - 1);
  }
  let removed = 0;
  while (queue.length) {
    const p = queue.pop()!;
    d[p * 4 + 3] = 0;
    removed++;
    const x = p % w;
    if (x > 0) visit(p - 1);
    if (x < w - 1) visit(p + 1);
    if (p >= w) visit(p - w);
    if (p < w * (h - 1)) visit(p + w);
  }
  if (removed > w * h * 0.995) throw new Error("Nothing would be left of this logo, so it was not changed.");

  context.putImageData(pixels, 0, 0);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("The picture could not be made.");
  return new File([blob], "logo.png", { type: "image/png" });
}
