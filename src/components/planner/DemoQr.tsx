import { useEffect, useState } from "react";

/** A QR picture for demo checkout and passes; it never encodes anything payable. */
export function DemoQr({ payload, size, alt }: { payload: string; size: number; alt: string }) {
  const [image, setImage] = useState("");
  useEffect(() => {
    let live = true;
    // Loaded on demand: the QR library is browser-only.
    import("qrcode")
      .then((library) => library.toDataURL(payload, { margin: 1, width: size * 2 }))
      .then((url) => {
        if (live) setImage(url);
      })
      .catch(() => setImage(""));
    return () => {
      live = false;
    };
  }, [payload, size]);
  return image ? (
    <img src={image} alt={alt} width={size} height={size} className="rounded-lg" />
  ) : (
    <div
      className="rounded-xl bg-secondary"
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}
