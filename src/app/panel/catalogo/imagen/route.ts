import { assertUser, AuthError } from "@/lib/auth";
import { ImageUploadError, signImageUrl, uploadImage } from "@/lib/blob";
import { MAX_PRODUCT_IMAGE_BYTES } from "../fields";

export async function POST(request: Request) {
  // El encabezado evita envíos desde formularios de otros orígenes.
  if (request.headers.get("x-catalog-image") !== "1") {
    return Response.json({ error: "Solicitud de imagen inválida." }, { status: 403 });
  }

  try {
    await assertUser("admin");
    const length = Number(request.headers.get("content-length"));
    if (length > MAX_PRODUCT_IMAGE_BYTES + 16 * 1024) {
      return Response.json({ error: "La imagen debe pesar como máximo 4 MB." }, { status: 413 });
    }

    const data = await request.formData().catch(() => null);
    const file = data?.get("image");
    if (!(file instanceof File) || file.size === 0) {
      return Response.json({ error: "Selecciona una imagen." }, { status: 400 });
    }
    if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
      return Response.json({ error: "La imagen debe pesar como máximo 4 MB." }, { status: 413 });
    }

    const url = await uploadImage(file, "products");
    return Response.json({ reference: signImageUrl(url) });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: 403 });
    if (error instanceof ImageUploadError) return Response.json({ error: error.message }, { status: 400 });
    console.error(error);
    return Response.json({ error: "No se pudo subir la imagen." }, { status: 500 });
  }
}
