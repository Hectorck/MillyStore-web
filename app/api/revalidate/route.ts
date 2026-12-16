import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import admin from "../../lib/firebase-admin";

export async function POST(req: Request) {
  try {
    const token = req.headers.get("authorization")?.split("Bearer ")[1];

    if (!token) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const decoded = await admin.auth().verifyIdToken(token);

    if (!decoded.admin) {
      return NextResponse.json({ error: "No eres admin" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const slug = body?.slug as string | undefined;

    // Revalidar páginas que listan productos
    revalidatePath("/");
    revalidatePath("/productos");
    revalidatePath("/ofertas");
    revalidatePath("/products-by-category");
    revalidatePath("/search-results");
    revalidatePath("/colecciones");

    // Revalidar la página de detalle del slug específico si se proporciona
    if (slug) {
      revalidatePath(`/${slug}`);
    }

    // Revalidate all product detail pages by revalidating the dynamic segment
    revalidatePath("/[slug]", "page");

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Error revalidating:", e);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
