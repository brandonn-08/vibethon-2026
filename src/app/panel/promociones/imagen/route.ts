import { assertUser, AuthError } from "@/lib/auth";
import { ImageUploadError, signImageUrl, uploadImage } from "@/lib/blob";
import { IMAGE_MAX_BYTES } from "../fields";

export async function POST(request: Request) {
  // Un formulario de otro origen no puede agregar un encabezado personalizado.
  if (request.headers.get("x-promotion-image") !== "1") {
    return Response.json({ error: "Solicitud de imagen inválida." }, { status: 403 });
  }

  try {
    await assertUser("admin");
    if (Number(request.headers.get("content-length")) > IMAGE_MAX_BYTES + 16 * 1024) {
      return Response.json({ error: "La imagen debe pesar como máximo 4 MB." }, { status: 413 });
    }

    const data = await request.formData().catch(() => null);
    const file = data?.get("image");
    if (!(file instanceof File) || file.size === 0) {
      return Response.json({ error: "Selecciona una imagen." }, { status: 400 });
    }
    if (file.size > IMAGE_MAX_BYTES) {
      return Response.json({ error: "La imagen debe pesar como máximo 4 MB." }, { status: 413 });
    }

    const url = await uploadImage(file, "promotions");
    return Response.json({ reference: signImageUrl(url) });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: 403 });
    if (error instanceof ImageUploadError) return Response.json({ error: error.message }, { status: 400 });
    console.error(error);
    return Response.json({ error: "No se pudo subir la imagen." }, { status: 500 });
  }
}
