// components/bobw-pickup-register-card.tsx
//
// Carte reutilisable : enregistre une boutique aupres du backend
// "bobw-pickup" (voir app/api/bobw-pickup/register/route.ts) et affiche
// le lien d'installation renvoye. Utilisee a la fois a la fin de l'assistant
// token Shopify (boutique deja connue) et dans l'onglet autonome (boutique
// saisie librement).
"use client";

import React, { useState } from "react";
import { AlertCircle, Check, Copy, Loader2 } from "lucide-react";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface BobwPickupRegisterCardProps {
  shop: string;
  onShopChange?: (shop: string) => void;
}

export function BobwPickupRegisterCard({
  shop,
  onShopChange,
}: BobwPickupRegisterCardProps) {
  const [clientId, setClientId] = useState<string>("");
  const [clientSecret, setClientSecret] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [installUrl, setInstallUrl] = useState<string>("");
  const [deployCommand, setDeployCommand] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);

  const register = async (): Promise<void> => {
    if (!shop || !clientId || !clientSecret) {
      setError("Boutique, Client ID et Client Secret sont requis");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/bobw-pickup/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shop, clientId, clientSecret }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Erreur ${response.status}`);
      }

      setInstallUrl(data.installUrl);
      setDeployCommand(data.deployCommand || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  };

  const copyDeployCommand = (): void => {
    navigator.clipboard.writeText(deployCommand);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div>
      <p className="mb-3 text-sm font-medium text-foreground">
        BOBW Pickup
      </p>

      {onShopChange ? (
        <Field className="mb-4">
          <FieldLabel htmlFor="bobw-pickup-shop">Nom de la boutique *</FieldLabel>
          <Input
            id="bobw-pickup-shop"
            type="text"
            value={shop}
            onChange={(e) => onShopChange(e.target.value)}
            placeholder="myshop (ou myshop.myshopify.com)"
          />
        </Field>
      ) : (
        <p className="mb-4 text-sm text-muted-foreground">
          App séparée (son propre Client ID/Secret), à installer en plus sur la
          boutique <span className="text-foreground">{shop}</span>.
        </p>
      )}

      {installUrl ? (
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-sm text-muted-foreground">
              1. Lance cette commande depuis ton terminal (session CLI déjà
              authentifiée) pour déployer sur cette app :
            </p>
            <div className="flex items-center gap-2 rounded-md border border-border bg-secondary/40 p-3">
              <code className="text-mono-caption flex-1 break-all text-foreground">
                {deployCommand}
              </code>
              <button
                onClick={copyDeployCommand}
                className="shrink-0 rounded-md p-1.5 text-muted-foreground transition hover:opacity-90"
                aria-label="Copier la commande"
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
              </button>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm text-muted-foreground">
              2. Une fois le déploiement terminé, installe l&apos;app :
            </p>
            <a
              href={installUrl}
              target="_blank"
              rel="noreferrer"
              className="text-mono-caps-button flex w-full items-center justify-center gap-2 rounded-md bg-secondary py-3 text-center text-secondary-foreground transition hover:opacity-90"
            >
              Installer BOBW Pickup
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <Field>
            <FieldLabel htmlFor="bobw-pickup-client-id">
              Client ID (BOBW Pickup) *
            </FieldLabel>
            <Input
              id="bobw-pickup-client-id"
              type="text"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="Client ID de l'app bobw-pickup"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="bobw-pickup-client-secret">
              Client Secret (BOBW Pickup) *
            </FieldLabel>
            <Input
              id="bobw-pickup-client-secret"
              type="password"
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
              placeholder="Client Secret de l'app bobw-pickup"
            />
          </Field>

          {error && (
            <div className="flex items-start gap-3 rounded-md border border-destructive/30 p-3">
              <AlertCircle
                className="mt-0.5 shrink-0 text-destructive"
                size={16}
              />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          <button
            onClick={register}
            disabled={loading || !shop || !clientId || !clientSecret}
            className="text-mono-caps-button flex w-full items-center justify-center gap-2 rounded-md bg-secondary py-3 text-secondary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30"
          >
            {loading && <Loader2 className="animate-spin" size={16} />}
            {loading
              ? "Enregistrement en cours..."
              : "Enregistrer et préparer l'installation"}
          </button>
        </div>
      )}
    </div>
  );
}
