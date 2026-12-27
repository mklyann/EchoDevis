import { CSSProperties, PointerEvent, useEffect, useRef, useState } from "react";

const TRACES = {
  lire: "M8 5v14l11-7z",
  pause: "M7 5h4v14H7zM13 5h4v14h-4z",
  muet: "M4 9v6h4l5 4V5L8 9zM16 9.5l5 5M21 9.5l-5 5",
  son: "M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11",
  ecran: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
};

const minutes = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

type Props = { src: string; affiche?: string; duree: number; carre?: boolean; titre: string };

// Les contrôles du navigateur sont trop petits pour le doigt et se posent sur l'image : ceux-ci sont dessous, à 44 px.
export default function Lecteur({ src, affiche, duree, carre, titre }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [joue, setJoue] = useState(false);
  const [muet, setMuet] = useState(true);
  const [temps, setTemps] = useState(0);

  // Rien n'est téléchargé avant que la vidéo soit à moitié visible. Sans le son, sinon les navigateurs refusent la lecture.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const vue = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        vue.disconnect();
        video.current?.play().catch(() => {});
      },
      { threshold: 0.5 },
    );
    vue.observe(video.current!);
    return () => vue.disconnect();
  }, []);

  function basculer() {
    const v = video.current!;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }

  function agrandir() {
    if (document.fullscreenElement) return void document.exitFullscreen();
    // L'iPhone n'agrandit que la vidéo elle-même, avec ses propres contrôles.
    if (document.fullscreenEnabled) video.current!.parentElement!.requestFullscreen().catch(() => {});
    else (video.current as { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.();
  }

  const bouton = (nom: string, trace: keyof typeof TRACES, action: () => void) => (
    <button type="button" aria-label={nom} title={nom} onClick={action}>
      <svg viewBox="0 0 24 24" width="24" height="24" fill={trace === "lire" || trace === "pause" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={TRACES[trace]} />
      </svg>
    </button>
  );

  function aller(secondes: number) {
    video.current!.currentTime = secondes;
    setTemps(secondes);
  }

  // Sur iPhone, seul le point répond au doigt : toute la barre doit répondre.
  function pointer(e: PointerEvent<HTMLInputElement>) {
    if (!e.buttons) return;
    const { left, width } = e.currentTarget.getBoundingClientRect();
    aller(Math.min(1, Math.max(0, (e.clientX - left) / width)) * duree);
  }

  return (
    <div className={carre ? "lecteur carre" : "lecteur"} role="group" aria-label={titre}>
      <video
        ref={video}
        src={src}
        poster={affiche}
        muted
        playsInline
        preload="none"
        onClick={basculer}
        onPlay={() => setJoue(true)}
        onPause={() => setJoue(false)}
        onTimeUpdate={(e) => setTemps(e.currentTarget.currentTime)}
        onVolumeChange={(e) => setMuet(e.currentTarget.muted)}
      />
      <div className="commandes">
        {bouton(joue ? "Mettre en pause" : "Lire la vidéo", joue ? "pause" : "lire", basculer)}
        <input
          type="range"
          aria-label="Position dans la vidéo"
          aria-valuetext={`${Math.floor(temps)} secondes sur ${duree}`}
          min={0}
          max={duree}
          step="any"
          value={temps}
          style={{ "--lu": temps / duree } as CSSProperties}
          onPointerDown={pointer}
          onPointerMove={pointer}
          onChange={(e) => aller(Number(e.target.value))}
        />
        <span>{`${minutes(temps)} / ${minutes(duree)}`}</span>
        {bouton(muet ? "Activer le son" : "Couper le son", muet ? "muet" : "son", () => (video.current!.muted = !muet))}
        {bouton("Plein écran", "ecran", agrandir)}
      </div>
    </div>
  );
}
