import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { getSnapshotPricing } from "../../../lib/pricing";

// Función para obtener URL de imagen proxy para correos
function getProxyImageUrl(url: string): string {
  if (!url) {
    return "https://via.placeholder.com/60x60?text=No+Image";
  }
  // Usar servicio de proxy de imágenes público para asegurar compatibilidad con correos
  try {
    const encodedUrl = encodeURIComponent(url);
    return `https://images.weserv.nl/?url=${encodedUrl}&w=60&h=60&fit=crop&output=webp`;
  } catch (error) {
    return url;
  }
}

function buildTransferenciaEmailText(orden: any, tipo: "cliente" | "dueño", siteName: string): string {
  const isCliente = tipo === "cliente";
  const domain = process.env.NEXT_PUBLIC_DOMAIN || "https://www.millystore.com.ec";

  let text = `${siteName}\n`;
  text += `${isCliente ? "Confirmación de tu pedido" : "Nuevo pedido recibido"}\n\n`;
  text += `Número de orden: ${orden.orderId || "N/A"}\n`;
  text += `Fecha: ${orden.createdAt ? new Date(orden.createdAt).toLocaleDateString("es-ES", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : "N/A"}\n`;
  text += `Estado: Esperando confirmación de pago\n\n`;

  if (isCliente) {
    text += `DATOS DE ENVÍO\n`;
    text += `Nombre: ${orden.datosCliente?.nombre || "N/A"}\n`;
    text += `Provincia: ${orden.datosEnvio?.nombreCiudad || orden.datosEnvio?.ciudad || "N/A"}\n`;
    text += `Ciudad: ${orden.datosEnvio?.zona || "N/A"}\n`;
    text += `Dirección: ${orden.datosEnvio?.direccion || "N/A"}\n\n`;
  } else {
    text += `DATOS DEL CLIENTE\n`;
    text += `Nombre: ${orden.datosCliente?.nombre || "N/A"}\n`;
    text += `Cédula/RUC: ${orden.datosCliente?.cedulaRuc || "N/A"}\n`;
    text += `Teléfono: ${orden.datosCliente?.telefono || "N/A"}\n`;
    text += `Email: ${orden.datosCliente?.email || "N/A"}\n`;
    text += `Provincia: ${orden.datosEnvio?.nombreCiudad || orden.datosEnvio?.ciudad || "N/A"}\n`;
    text += `Ciudad: ${orden.datosEnvio?.zona || "N/A"}\n`;
    text += `Dirección: ${orden.datosEnvio?.direccion || "N/A"}\n\n`;
  }

  if (!isCliente && orden.evidenciaTransferencia) {
    text += `Comprobante de pago: ${orden.evidenciaTransferencia}\n\n`;
  }

  text += `PRODUCTOS\n`;
  if (orden.productos && Array.isArray(orden.productos)) {
    orden.productos.forEach((p: any) => {
      const { finalPrice: precioUnit } = getSnapshotPricing(p);
      const cantidad = Number(p.cantidad || 1);
      const subtotal = precioUnit * cantidad;
      text += `- ${p.nombre || "Producto"}\n`;
      text += `  Cantidad: ${cantidad}\n`;
      text += `  Precio: $${precioUnit.toFixed(2)}\n`;
      text += `  Subtotal: $${subtotal.toFixed(2)}\n`;
    });
  }

  text += `\nTOTALES\n`;
  text += `Subtotal productos: $${((orden.total || 0) - (orden.datosEnvio?.costoEnvio || 0)).toFixed(2)}\n`;
  text += `Costo de envío (${orden.datosEnvio?.nombreCiudad || orden.datosEnvio?.ciudad || "N/A"}): $${(orden.datosEnvio?.costoEnvio || 0).toFixed(2)}\n`;
  text += `Total a pagar: $${(orden.total || 0).toFixed(2)}\n\n`;

  if (isCliente) {
    text += `INFORMACIÓN IMPORTANTE\n`;
    text += `Tu pedido está siendo procesado. Te notificaremos cuando esté confirmado.\n`;
    text += `Tiempo estimado: 1-2 horas hábiles\n\n`;
  } else {
    text += `ACCIÓN REQUERIDA\n`;
    text += `Revisa el comprobante de pago y confirma el pedido desde el panel de administración.\n`;
    text += `Ver en panel: ${domain}/admin/pedidos\n\n`;
  }

  text += `Este correo fue enviado automáticamente por ${siteName}\n`;
  text += `© ${new Date().getFullYear()} ${siteName}. Todos los derechos reservados.\n`;
  text += `Visítanos en: ${domain}`;

  return text;
}

function buildTransferenciaEmailHTML(orden: any, tipo: "cliente" | "dueño"): string {
  const isCliente = tipo === "cliente";
  const emailTo = isCliente ? orden.datosCliente?.email : process.env.OWNER_EMAIL || "dueño@millystore.com";
  const siteName = process.env.SITE_NAME || "MillyStore";
  const domain = process.env.NEXT_PUBLIC_DOMAIN || "https://www.millystore.com.ec";

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
</head>
<body style="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#fafafa;margin:0;padding:20px;line-height:1.6;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:white;border-radius:16px;box-shadow:0 4px 12px rgba(0,0,0,0.08);overflow:hidden;">
    <tr>
      <td>
        <!-- Header con gradiente moderno -->
        <table width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg, #ec4899 0%, #f472b6 50%, #fb7185 100%);border-radius:16px 16px 0 0;">
          <tr>
            <td style="padding:40px 32px;text-align:center;color:white;">
              <h1 style="margin:0 0 8px;font-size:32px;font-weight:700;letter-spacing:-0.5px;">${siteName}</h1>
              <p style="margin:0;font-size:15px;opacity:0.95;font-weight:500;">${isCliente ? "Confirmación de tu pedido" : "Nuevo pedido recibido"}</p>
            </td>
          </tr>
        </table>

        <!-- Número de orden y estado -->
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:28px 32px;">
              <div style="background:linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%);border-left:5px solid #ec4899;padding:20px;border-radius:8px;">
                <p style="margin:0 0 6px;font-size:11px;color:#831843;text-transform:uppercase;letter-spacing:1px;font-weight:700;">Número de orden</p>
                <p style="margin:0;font-size:28px;font-weight:700;color:#be185d;">${orden.orderId || "N/A"}</p>
                <p style="margin:10px 0 0;font-size:14px;color:#831843;">Fecha: ${orden.createdAt ? new Date(orden.createdAt).toLocaleDateString("es-ES", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : "N/A"}</p>
                <p style="margin:6px 0 0;font-size:14px;color:#db2777;font-weight:600;">Estado: Esperando confirmación de pago</p>
              </div>
            </td>
          </tr>
        </table>

        ${isCliente ? `
        <!-- Datos del cliente -->
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:0 32px 24px;">
              <h2 style="margin:0 0 16px;font-size:18px;font-weight:700;color:#1f2937;">Datos de envío</h2>
              <div style="background:#fdf2f8;border-radius:12px;padding:20px;border:1px solid #fbcfe8;">
                <p style="margin:0 0 10px;font-size:15px;color:#374151;"><strong>Nombre:</strong> ${orden.datosCliente?.nombre || "N/A"}</p>
                <p style="margin:0 0 10px;font-size:15px;color:#374151;"><strong>Provincia:</strong> ${orden.datosEnvio?.nombreCiudad || orden.datosEnvio?.ciudad || "N/A"}</p>
                <p style="margin:0 0 10px;font-size:15px;color:#374151;"><strong>Ciudad:</strong> ${orden.datosEnvio?.zona || "N/A"}</p>
                <p style="margin:0;font-size:15px;color:#374151;"><strong>Dirección:</strong> ${orden.datosEnvio?.direccion || "N/A"}</p>
              </div>
            </td>
          </tr>
        </table>
        ` : `
        <!-- Datos del cliente (para el dueño) -->
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:0 32px 24px;">
              <h2 style="margin:0 0 16px;font-size:18px;font-weight:700;color:#1f2937;">Datos del cliente</h2>
              <div style="background:#fdf2f8;border-radius:12px;padding:20px;border:1px solid #fbcfe8;">
                <p style="margin:0 0 10px;font-size:15px;color:#374151;"><strong>Nombre:</strong> ${orden.datosCliente?.nombre || "N/A"}</p>
                <p style="margin:0 0 10px;font-size:15px;color:#374151;"><strong>Cédula/RUC:</strong> ${orden.datosCliente?.cedulaRuc || "N/A"}</p>
                <p style="margin:0 0 10px;font-size:15px;color:#374151;"><strong>Teléfono:</strong> ${orden.datosCliente?.telefono || "N/A"}</p>
                <p style="margin:0 0 10px;font-size:15px;color:#374151;"><strong>Email:</strong> ${orden.datosCliente?.email || "N/A"}</p>
                <p style="margin:0 0 10px;font-size:15px;color:#374151;"><strong>Provincia:</strong> ${orden.datosEnvio?.nombreCiudad || orden.datosEnvio?.ciudad || "N/A"}</p>
                <p style="margin:0 0 10px;font-size:15px;color:#374151;"><strong>Ciudad:</strong> ${orden.datosEnvio?.zona || "N/A"}</p>
                <p style="margin:0;font-size:15px;color:#374151;"><strong>Dirección:</strong> ${orden.datosEnvio?.direccion || "N/A"}</p>
              </div>
            </td>
          </tr>
        </table>
        `}

        ${!isCliente && orden.evidenciaTransferencia ? `
        <!-- Evidencia de transferencia (solo para dueño) -->
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:0 32px 24px;">
              <h2 style="margin:0 0 16px;font-size:18px;font-weight:700;color:#1f2937;">Comprobante de pago</h2>
              <div style="background:#fdf4ff;border-radius:12px;padding:20px;border:1px solid #e9d5ff;text-align:center;">
                <a href="${orden.evidenciaTransferencia}" target="_blank" style="display:inline-block;">
                  <img src="${orden.evidenciaTransferencia}" alt="Comprobante de pago" style="max-width:100%;height:auto;border-radius:12px;border:2px solid #e9d5ff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
                </a>
                <p style="margin:12px 0 0;font-size:14px;color:#9333ea;">
                  <a href="${orden.evidenciaTransferencia}" target="_blank" style="color:#9333ea;text-decoration:underline;font-weight:600;">Ver comprobante completo</a>
                </p>
              </div>
            </td>
          </tr>
        </table>
        ` : ""}

        <!-- Tabla de productos -->
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:0 32px 24px;">
              <h2 style="margin:0 0 16px;font-size:18px;font-weight:700;color:#1f2937;">Productos</h2>
              <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                <thead>
                  <tr style="background:#fdf2f8;border-bottom:3px solid #fbcfe8;">
                    <th style="padding:14px 10px;text-align:left;font-size:13px;font-weight:700;color:#831843;">Imagen</th>
                    <th style="padding:14px 10px;text-align:left;font-size:13px;font-weight:700;color:#831843;">Producto</th>
                    <th style="padding:14px 10px;text-align:center;font-size:13px;font-weight:700;color:#831843;width:60px;">Cant.</th>
                    <th style="padding:14px 10px;text-align:right;font-size:13px;font-weight:700;color:#831843;width:100px;">Precio</th>
                    <th style="padding:14px 10px;text-align:right;font-size:13px;font-weight:700;color:#831843;width:100px;">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    orden.productos && Array.isArray(orden.productos)
                      ? orden.productos.map((p: any) => {
                          const { finalPrice: precioUnit, discount: descuento, hasDiscount: hasDescuento } = getSnapshotPricing(p);
                          const cantidad = Number(p.cantidad || 1);
                          const subtotal = precioUnit * cantidad;
                          const imagen = getProxyImageUrl(p.imagen || p.imagenes?.[0] || "");
                          let variantText = "";

                          // Variaciones dinámicas
                          if (p.selectedVariationsConNombres) {
                            const variants = Object.values(p.selectedVariationsConNombres).map((v: any) => `${v.nombre}: ${v.valor}`).join(", ");
                            if (variants) variantText = `<br><span style="font-size:12px;color:#9ca3af;">${variants}</span>`;
                          }

                          return `
                    <tr style="border-bottom:1px solid #fce7f3;">
                      <td style="padding:14px 10px;text-align:center;">
                        <img src="${imagen}" alt="${p.nombre}" width="60" height="60" style="width:60px;height:60px;object-fit:contain;border-radius:10px;border:2px solid #fce7f3;display:block;" border="0">
                      </td>
                      <td style="padding:14px 10px;font-size:14px;color:#374151;">
                        <strong>${p.nombre || "Producto"}</strong>
                        ${variantText}
                        ${hasDescuento ? `<br><span style="font-size:12px;color:#dc2626;font-weight:600;">-${Math.round(descuento)}% OFF</span>` : ""}
                      </td>
                      <td style="padding:14px 10px;text-align:center;font-size:14px;color:#374151;font-weight:600;">${cantidad}</td>
                      <td style="padding:14px 10px;text-align:right;font-size:14px;color:#374151;">$${precioUnit.toFixed(2)}</td>
                      <td style="padding:14px 10px;text-align:right;font-size:14px;font-weight:700;color:#be185d;">$${subtotal.toFixed(2)}</td>
                    </tr>
                  `;
                        })
                      : "<tr><td colspan=5 style='padding:14px;text-align:center;color:#9ca3af;'>No hay productos</td></tr>"
                  }
                </tbody>
              </table>
            </td>
          </tr>

          <!-- Totales -->
          <tr>
            <td style="padding:0 32px 24px;">
              <div style="background:linear-gradient(135deg, #fdf2f8 0%, #fce7f3 100%);border-radius:12px;padding:24px;border:2px solid #fbcfe8;">
                <div style="display:flex;justify-content:space-between;margin-bottom:12px;font-size:15px;">
                  <span style="color:#831843;">Subtotal productos:</span>
                  <span style="color:#1f2937;font-weight:600;">$${((orden.total || 0) - (orden.datosEnvio?.costoEnvio || 0)).toFixed(2)}</span>
                </div>
                <div style="display:flex;justify-content:space-between;margin-bottom:12px;font-size:15px;">
                  <span style="color:#831843;">Costo de envío (${orden.datosEnvio?.nombreCiudad || orden.datosEnvio?.ciudad || "N/A"}):</span>
                  <span style="color:#1f2937;font-weight:600;">$${(orden.datosEnvio?.costoEnvio || 0).toFixed(2)}</span>
                </div>
                <div style="display:flex;justify-content:space-between;padding-top:16px;border-top:2px solid #fbcfe8;font-size:18px;font-weight:700;">
                  <span style="color:#1f2937;">Total a pagar:</span>
                  <span style="color:#be185d;">$${(orden.total || 0).toFixed(2)}</span>
                </div>
              </div>
            </td>
          </tr>
        </table>

        ${isCliente ? `
        <!-- Info para el cliente -->
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:0 32px 24px;">
              <div style="background:linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);border:2px solid #fcd34d;border-radius:12px;padding:20px 24px;">
                <p style="margin:0 0 10px;font-size:15px;color:#92400e;font-weight:700;">Información importante</p>
                <p style="margin:0 0 10px;font-size:14px;color:#92400e;">
                  Tu pedido está siendo procesado. Te notificaremos cuando esté confirmado.
                </p>
                <p style="margin:0;font-size:14px;color:#92400e;">
                  Tiempo estimado: 1-2 horas hábiles
                </p>
              </div>
            </td>
          </tr>
        </table>
        ` : `
        <!-- Info para el dueño -->
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:0 32px 24px;">
              <div style="background:linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);border:2px solid #93c5fd;border-radius:12px;padding:20px 24px;">
                <p style="margin:0 0 10px;font-size:15px;color:#1e40af;font-weight:700;">Acción requerida</p>
                <p style="margin:0 0 10px;font-size:14px;color:#1e40af;">
                  Revisa el comprobante de pago y confirma el pedido desde el panel de administración.
                </p>
                <p style="margin:0;font-size:14px;color:#1e40af;">
                  <a href="${domain}/admin/pedidos" style="color:#1e40af;font-weight:700;text-decoration:underline;">Ver en panel de administración</a>
                </p>
              </div>
            </td>
          </tr>
        </table>
        `}

        <!-- Footer -->
        <tr>
          <td style="background:#fdf2f8;padding:24px 32px;text-align:center;border-top:1px solid #fbcfe8;border-radius:0 0 16px 16px;">
            <p style="margin:0 0 10px;font-size:13px;color:#831843;">Este correo fue enviado automáticamente por ${siteName}</p>
            <p style="margin:0;font-size:12px;color:#9ca3af;">© ${new Date().getFullYear()} ${siteName}. Todos los derechos reservados.</p>
            <p style="margin:12px 0 0;font-size:12px;color:#9ca3af;">
              <a href="${domain}" style="color:#be185d;text-decoration:none;font-weight:600;">Visitar ${siteName}</a>
            </p>
          </td>
        </tr>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

export async function POST(req: NextRequest) {
  try {
    const { orden, tipo } = await req.json();

    if (!orden || !tipo || (tipo !== "cliente" && tipo !== "dueño")) {
      return NextResponse.json(
        { error: "Parámetros inválidos" },
        { status: 400 }
      );
    }

    const email = tipo === "cliente"
      ? (orden.datosCliente?.email || orden.guestEmail || orden.userEmail)
      : process.env.OWNER_EMAIL || "dueño@millystore.com";

    if (!email || typeof email !== "string" || email.trim() === "" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return NextResponse.json(
        { error: "Email inválido" },
        { status: 400 }
      );
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    if (!resendApiKey) {
      console.error("[send-transferencia-email] RESEND_API_KEY no configurado");
      return NextResponse.json(
        { error: "Servicio de email no disponible" },
        { status: 500 }
      );
    }

    const resend = new Resend(resendApiKey);

    const emailFrom = process.env.EMAIL_FROM || "pedidos@millystore.com";
    const emailReplyTo = process.env.EMAIL_REPLY_TO || "soporte@millystore.com";
    const siteName = process.env.SITE_NAME || "MillyStore";

    const htmlContent = buildTransferenciaEmailHTML(orden, tipo);

    const emailResponse = await resend.emails.send({
      from: emailFrom,
      to: email.trim(),
      subject: tipo === "cliente"
        ? `Tu orden #${orden.orderId} - Pago pendiente de aprobación - ${siteName}`
        : `Nueva orden #${orden.orderId} - Transferencia pendiente - ${siteName}`,
      html: htmlContent,
      text: buildTransferenciaEmailText(orden, tipo, siteName),
      replyTo: emailReplyTo,
    });

    if (emailResponse.error) {
      console.error("[send-transferencia-email] Resend error:", emailResponse.error);
      return NextResponse.json(
        { error: "Error al enviar el correo" },
        { status: 500 }
      );
    }

    console.log(
      `✅ [TRANSFERENCIA_EMAIL_ENVIADO] ${orden.orderId} | ` +
      `Tipo: ${tipo} | ` +
      `Email: ${email.trim()} | ` +
      `ResendId: ${emailResponse.data?.id}`
    );

    return NextResponse.json({
      success: true,
      message: `Email enviado a ${email.trim()}`,
      resendId: emailResponse.data?.id,
    });
  } catch (err: any) {
    console.error("[send-transferencia-email] ❌ Error:", err);
    return NextResponse.json(
      { error: err.message || "Error al enviar el correo" },
      { status: 500 }
    );
  }
}
