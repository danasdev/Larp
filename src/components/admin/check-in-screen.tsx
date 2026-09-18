"use client";

import { Maximize2, Minimize2, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { refreshCheckInQrAction } from "@/server/actions/meeting.actions";

type Payload = { qrDataUrl: string; checkInUrl: string; expiresInSeconds: number };

/**
 * QR de presença projetado na sala.
 *
 * O código é regerado no servidor a cada janela de 30 s — um print compartilhado
 * no grupo perde a validade quase imediatamente. Enquanto está aberto, a lista
 * de presença da página é atualizada periodicamente para acompanhar as
 * confirmações ao vivo.
 */
export function CheckInScreen({
  meetingId,
  initial,
}: {
  meetingId: string;
  initial: Payload | null;
}) {
  const router = useRouter();
  const [payload, setPayload] = useState<Payload | null>(initial);
  const [countdown, setCountdown] = useState(initial?.expiresInSeconds ?? 0);
  const [fullscreen, setFullscreen] = useState(false);
  const ticks = useRef(0);

  const refresh = useCallback(async () => {
    const next = await refreshCheckInQrAction(meetingId);

    setPayload(next);
    setCountdown(next?.expiresInSeconds ?? 0);

    // A lista de presença é recarregada a cada ~4 rotações, sem pesar no servidor.
    ticks.current += 1;
    if (ticks.current % 4 === 0) router.refresh();
  }, [meetingId, router]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((value) => {
        if (value <= 1) {
          void refresh();
          return 30;
        }
        return value - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [refresh]);

  if (!payload) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-surface p-8 text-center">
        <p className="text-sm text-ink-muted">
          O check-in está fechado. Abra o check-in para projetar o QR na sala.
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-xl border border-gold-500/30 bg-surface p-6",
        fullscreen &&
          "fixed inset-0 z-50 flex flex-col items-center justify-center rounded-none border-0 bg-void p-8",
      )}
    >
      <div className={cn("mb-4 flex items-center justify-between gap-3", fullscreen && "w-full max-w-2xl")}>
        <div>
          <p className="label-tech">Check-in aberto</p>
          <p className="text-sm text-ink-muted">Aponte a câmera do celular para o código</p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setFullscreen((value) => !value)}
        >
          {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          {fullscreen ? "Sair" : "Projetar"}
        </Button>
      </div>

      <div className={cn("flex flex-col items-center gap-4", fullscreen && "w-full max-w-2xl")}>
        {/* O QR é gerado no servidor e entregue como data URI. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={payload.qrDataUrl}
          alt="QR code para confirmar presença"
          className={cn(
            "rounded-xl border-4 border-white bg-white",
            fullscreen ? "w-full max-w-[min(70vh,32rem)]" : "w-full max-w-xs",
          )}
        />

        <div className="flex w-full items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-overlay">
            <div
              className="h-full rounded-full bg-gold-500 transition-[width] duration-1000 ease-linear"
              style={{ width: `${(countdown / 30) * 100}%` }}
            />
          </div>
          <span className="font-mono text-xs text-ink-dim tabular-nums">
            novo código em {countdown}s
          </span>
        </div>

        <p className="text-center text-xs text-ink-dim">
          O código muda a cada 30 segundos — uma foto compartilhada não serve para marcar
          presença de quem não está na sala.
        </p>

        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center gap-1.5 text-xs text-ink-muted transition-colors hover:text-gold-400"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Gerar agora
        </button>
      </div>
    </div>
  );
}
