interface Store {
  name: string;
  artist: string;
  recordCompany: string;
  label?: string;
  apiKey: string;
  plan?: string;
  refreshToken?: string;
  tokenExpiresAt?: string;
  clientId?: string;
  clientSecret?: string;
}
// BOBW-BACKSTAGE remplace BOBW-CHARTS comme destination d'onboarding des
// boutiques (CHARTS devient progressivement legacy). Route protégée par le
// bearer interne existant de BACKSTAGE (API_SECRET_KEY, même secret des deux
// côtés) — contrairement à l'ancienne route CHARTS qui n'avait aucune
// protection.
export async function addStoreInDB(data: Store): Promise<void> {
  const internalUrl = process.env.BACKSTAGE_URL + "/internal/stores";
  const internalSecret = process.env.BACKSTAGE_SECRET;

  if (!internalUrl || !internalSecret) {
    throw new Error(
      "Configuration serveur manquante (BACKSTAGE_URL / BACKSTAGE_SECRET)",
    );
  }

  try {
    const res = await fetch(internalUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${internalSecret}`,
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error("Erreur lors de l'ajout du store:", res.status, errorText);
      throw new Error(`Erreur ${res.status}: ${errorText}`);
    }

    const result = await res.json();
    console.log("Store ajouté avec succès:", result);
  } catch (error) {
    console.error("Erreur lors de l'enregistrement du store:", error);
    throw error;
  }
}
