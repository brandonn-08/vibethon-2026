import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "La Rosinelda · Heladería, frutería y cafetería en Ibarra desde 1988";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const logo = await readFile(join(process.cwd(), "public/logo-rosinelda.png"));

  return new ImageResponse(
    (
      <div style={{
        display: "flex",
        alignItems: "center",
        width: "100%",
        height: "100%",
        padding: 72,
        gap: 56,
        background: "#61340E",
        color: "#FFFFFF",
      }}>
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 356,
          height: 356,
          flexShrink: 0,
          borderRadius: 32,
          background: "#FFFFFF",
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/png;base64,${logo.toString("base64")}`} width={312} height={312} alt="" style={{ objectFit: "contain" }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 59, fontWeight: 700 }}>La Rosinelda</div>
          <div style={{ fontSize: 37 }}>Heladería · Frutería · Cafetería</div>
          <div style={{ fontSize: 34, color: "#FBD356" }}>Ibarra desde 1988</div>
        </div>
      </div>
    ),
    size,
  );
}
