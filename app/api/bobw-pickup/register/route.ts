// app/api/bobw-pickup/register/route.ts
//
// Enregistre une boutique aupres du backend "bobw-pickup"
// (BOBW-POINT-RELAIS) : chaque boutique a sa propre app Shopify (client_id/
// secret), creee dans sa propre organisation Dev Dashboard. Cette route ne
// fait que relayer vers la route interne du backend, qui elle enregistre la
// boutique en base et renvoie le lien d'installation + la commande de
// deploiement a executer manuellement (le deploiement lui-meme n'est pas
// automatise : un compte de service Shopify est scope a une seule
// organisation, donc a une seule boutique - voir
// app/routes/internal.register-store.jsx dans BOBW-POINT-RELAIS).
//
// Le secret partage (BOBW_PICKUP_INTERNAL_SECRET) reste cote serveur, jamais
// expose au navigateur - meme logique que /api/shopify/token pour le
// client_secret Shopify.
import { NextRequest, NextResponse } from "next/server";

interface BobwPickupRegisterRequest {
  shop: string;
  clientId: string;
  clientSecret: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: BobwPickupRegisterRequest = await request.json();
    const { shop, clientId, clientSecret } = body;

    if (!shop || !clientId || !clientSecret) {
      return NextResponse.json(
        { error: "Paramètres manquants : shop, clientId et clientSecret sont requis" },
        { status: 400 },
      );
    }

    const internalUrl = process.env.BOBW_PICKUP_INTERNAL_URL;
    const internalSecret = process.env.BOBW_PICKUP_INTERNAL_SECRET;

    if (!internalUrl || !internalSecret) {
      return NextResponse.json(
        { error: "Configuration serveur manquante (BOBW_PICKUP_INTERNAL_URL / BOBW_PICKUP_INTERNAL_SECRET)" },
        { status: 500 },
      );
    }

    const response = await fetch(internalUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Internal-Secret": internalSecret,
      },
      body: JSON.stringify({ shop, clientId, clientSecret }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || `Erreur backend (${response.status})`, details: data.details },
        { status: response.status },
      );
    }

    return NextResponse.json({
      installUrl: data.installUrl,
      deployCommand: data.deployCommand,
    });
  } catch (error) {
    console.error("Erreur lors de l'enregistrement BOBW Pickup:", error);
    return NextResponse.json(
      {
        error: "Erreur serveur lors de l'enregistrement",
        details: error instanceof Error ? error.message : "Erreur inconnue",
      },
      { status: 500 },
    );
  }
}
