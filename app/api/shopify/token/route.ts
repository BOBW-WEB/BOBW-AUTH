// app/api/shopify/token/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { addStoreInDB } from '@/service/blueprint/store';

interface ShopifyTokenRequest {
  client_id: string;
  client_secret: string;
  code: string;
  shop: string;
  artist: string;
  recordCompany: string;
  label?: string;
}

interface ShopifyTokenResponse {
  access_token: string;
  scope: string;
  refresh_token?: string;
  expires_in?: number;
}

export async function POST(request: NextRequest) {
  try {
    const body: ShopifyTokenRequest = await request.json();
    const { client_id, client_secret, code, shop, artist, recordCompany, label } = body;

    // Validation des paramètres requis
    if (!client_id || !client_secret || !code || !shop || !artist) {
      return NextResponse.json(
        { error: 'Paramètres manquants : client_id, client_secret, code, shop et artist sont requis' },
        { status: 400 }
      );
    }

    // Normaliser le nom du shop
    const shopDomain = shop.includes('.myshopify.com') 
      ? shop 
      : `${shop}.myshopify.com`;

    // Appel direct à Shopify depuis le serveur (pas de proxy CORS nécessaire)
    const shopifyUrl = `https://${shopDomain}/admin/oauth/access_token`;

    const response = await fetch(shopifyUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id,
        client_secret,
        code,
        // Shopify n'accepte plus les tokens non-expirants pour les apps custom
        // créées depuis le 1er décembre 2026 : sans ce paramètre, l'échange
        // renvoie quand même un token classique qui finit par être rejeté.
        expiring: 1
      })
    });

    // Gestion des erreurs de Shopify
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Erreur Shopify:', errorText);
      
      return NextResponse.json(
        { 
          error: `Erreur Shopify (${response.status})`,
          details: errorText 
        },
        { status: response.status }
      );
    }

    const data: ShopifyTokenResponse = await response.json();

    // Vérification que le token a bien été reçu
    if (!data.access_token) {
      return NextResponse.json(
        { error: 'Token non reçu dans la réponse de Shopify' },
        { status: 500 }
      );
    }

    // Ajouter le store en base de données
    const shopName = shopDomain.replace('.myshopify.com', '');
    await addStoreInDB({
      name: shopName,
      artist: artist,
      recordCompany: recordCompany || ' ',
      label: label || ' ',
      apiKey: data.access_token,
      plan: '',
      refreshToken: data.refresh_token,
      tokenExpiresAt: data.expires_in
        ? new Date(Date.now() + data.expires_in * 1000).toISOString()
        : undefined,
      // Sauvegardés pour pouvoir rafraîchir refreshToken plus tard — avant ce
      // changement, ils n'étaient jamais persistés après l'échange du code.
      clientId: client_id,
      clientSecret: client_secret,
    });

    // Retourner le token au frontend
    return NextResponse.json({
      access_token: data.access_token,
      scope: data.scope,
      expires_in: data.expires_in
    });

  } catch (error) {
    console.error('Erreur lors de l\'échange du token:', error);
    
    return NextResponse.json(
      { 
        error: 'Erreur serveur lors de l\'échange du code',
        details: error instanceof Error ? error.message : 'Erreur inconnue'
      },
      { status: 500 }
    );
  }
}
