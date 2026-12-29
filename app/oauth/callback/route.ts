import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const state = searchParams.get("state");

  if (error) {
    return NextResponse.json(
      { error: "No se autorizó la conexión con Hevy." },
      { status: 400 }
    );
  }

  if (!code) {
    return NextResponse.json(
      { error: "Falta el código de autorización de Hevy." },
      { status: 400 }
    );
  }

  if (!state) {
    return NextResponse.json(
      { error: "Falta el parámetro de seguridad state." },
      { status: 400 }
    );
  }

  // Aún no intercambia el código: primero hay que validar state
  // contra el valor generado al iniciar la autorización.

  return NextResponse.json({
    message: "Hevy devolvió un código. Falta completar el intercambio seguro.",
    codeReceived: true,
  });
}
