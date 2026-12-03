import React, { useEffect, useRef, useState, useCallback } from 'react';

interface CleanYouTubePlayerProps {
  videoId?: string;
  src?: string;
  isMaximized: boolean;
  onToggleMaximize: () => void;
  lang: 'pt' | 'en';
}

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const CleanYouTubePlayer: React.FC<CleanYouTubePlayerProps> = ({
  videoId,
  src,
  isMaximized,
  onToggleMaximize,
  lang,
}) => {
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const htmlVideoRef = useRef<HTMLVideoElement | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStartedOnce, setHasStartedOnce] = useState(Boolean(src));
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [showControls, setShowControls] = useState(true);
  const hideControlsTimerRef = useRef<number | null>(null);

  const enforceHighQuality = useCallback((player: any) => {
    try {
      if (!player || typeof player.setPlaybackQuality !== 'function') return;
      const levels: string[] =
        typeof player.getAvailableQualityLevels === 'function'
          ? player.getAvailableQualityLevels()
          : [];
      if (levels.includes('hd1440')) {
        player.setPlaybackQuality('hd1440');
      } else if (levels.includes('hd1080')) {
        player.setPlaybackQuality('hd1080');
      } else {
        player.setPlaybackQuality('hd1440');
      }
    } catch {
      // Ignore if YT API not ready
    }
  }, []);

  // Initialize YouTube player when videoId is provided
  useEffect(() => {
    if (!videoId) return;
    let isMounted = true;

    const initPlayer = () => {
      if (!isMounted || !ytContainerRef.current || !window.YT?.Player) return;

      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore
        }
      }

      playerRef.current = new window.YT.Player(ytContainerRef.current, {
        videoId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          rel: 0,
          showinfo: 0,
          modestbranding: 1,
          iv_load_policy: 3,
          disablekb: 1,
          fs: 0,
          playsinline: 1,
          vq: 'hd1440',
        },
        events: {
          onReady: (event: any) => {
            if (!isMounted) return;
            setIsReady(true);
            const d = event.target.getDuration?.() || 0;
            if (d > 0) setDuration(d);
            enforceHighQuality(event.target);
            event.target.playVideo?.();
          },
          onPlaybackQualityChange: (event: any) => {
            if (!isMounted) return;
            if (event.data !== 'hd1440' && event.data !== 'hd1080') {
              enforceHighQuality(event.target);
            }
          },
          onStateChange: (event: any) => {
            if (!isMounted || !window.YT) return;
            const state = event.data;
            if (state === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              setHasStartedOnce(true);
              const d = event.target.getDuration?.() || 0;
              if (d > 0) setDuration(d);
              enforceHighQuality(event.target);
            } else if (state === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false);
            } else if (state === window.YT.PlayerState.ENDED) {
              setIsPlaying(false);
              event.target.seekTo?.(0, true);
              event.target.playVideo?.();
            }
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        initPlayer();
      };
    }

    return () => {
      isMounted = false;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore
        }
      }
    };
  }, [videoId, enforceHighQuality]);

  // Poll YouTube current time
  useEffect(() => {
    if (!videoId || !isReady) return;
    const interval = window.setInterval(() => {
      const p = playerRef.current;
      if (p && typeof p.getCurrentTime === 'function') {
        const t = p.getCurrentTime() || 0;
        setCurrentTime(t);
        const d = p.getDuration?.() || 0;
        if (d > 0 && d !== duration) setDuration(d);
      }
    }, 150);
    return () => clearInterval(interval);
  }, [videoId, isReady, duration]);

  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimerRef.current) {
      window.clearTimeout(hideControlsTimerRef.current);
    }
    hideControlsTimerRef.current = window.setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 2400);
  }, [isPlaying]);

  const togglePlay = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (src && htmlVideoRef.current) {
        const v = htmlVideoRef.current;
        if (v.paused) {
          v.play().catch(() => {});
        } else {
          v.pause();
        }
        return;
      }
      const p = playerRef.current;
      if (!p) return;
      if (isPlaying) {
        p.pauseVideo?.();
      } else {
        enforceHighQuality(p);
        p.playVideo?.();
      }
    },
    [src, isPlaying, enforceHighQuality]
  );

  const handleSeek = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      e.stopPropagation();
      const nextTime = parseFloat(e.target.value);
      setCurrentTime(nextTime);
      if (src && htmlVideoRef.current) {
        htmlVideoRef.current.currentTime = nextTime;
      } else {
        playerRef.current?.seekTo?.(nextTime, true);
      }
    },
    [src]
  );

  const toggleMute = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (src && htmlVideoRef.current) {
        const v = htmlVideoRef.current;
        v.muted = !v.muted;
        setIsMuted(v.muted);
        return;
      }
      const p = playerRef.current;
      if (!p) return;
      if (isMuted) {
        p.unMute?.();
        setIsMuted(false);
      } else {
        p.mute?.();
        setIsMuted(true);
      }
    },
    [src, isMuted]
  );

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      e.stopPropagation();
      const nextVol = parseInt(e.target.value, 10);
      setVolume(nextVol);
      const muted = nextVol === 0;
      setIsMuted(muted);

      if (src && htmlVideoRef.current) {
        htmlVideoRef.current.volume = nextVol / 100;
        htmlVideoRef.current.muted = muted;
      } else if (playerRef.current) {
        playerRef.current.setVolume?.(nextVol);
        if (muted) {
          playerRef.current.mute?.();
        } else {
          playerRef.current.unMute?.();
        }
      }
    },
    [src]
  );

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      data-protected-media="true"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      onClick={togglePlay}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onToggleMaximize();
      }}
      className={`relative flex items-center justify-center bg-black shadow-2xl overflow-hidden select-none cursor-pointer ${
        isMaximized
          ? 'w-screen h-screen rounded-none border-0'
          : src
            ? 'max-h-[48vh] sm:max-h-[58vh] md:h-[64vh] md:max-h-[64vh] w-auto max-w-full rounded-lg border border-brand-border/60'
            : 'max-h-[48vh] sm:max-h-[58vh] md:h-[64vh] md:max-h-[64vh] aspect-video max-w-full rounded-lg border border-brand-border/60'
      }`}
    >
      {src ? (
        <video
          ref={htmlVideoRef}
          src={src}
          autoPlay
          playsInline
          preload="auto"
          draggable={false}
          controlsList="nodownload noplaybackrate noremoteplayback"
          disablePictureInPicture
          disableRemotePlayback
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            setDuration(v.duration || 0);
            setIsReady(true);
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime || 0);
          }}
          onPlay={() => {
            setIsPlaying(true);
            setHasStartedOnce(true);
          }}
          onPause={() => setIsPlaying(false)}
          onEnded={(e) => {
            e.currentTarget.currentTime = 0;
            e.currentTarget.play().catch(() => {});
          }}
          className={`w-auto max-w-full object-contain pointer-events-none ${
            isMaximized
              ? 'h-screen max-h-screen'
              : 'max-h-[48vh] sm:max-h-[58vh] md:h-[64vh] md:max-h-[64vh]'
          }`}
        >
          <source src={src} type="video/mp4" />
        </video>
      ) : (
        <>
          {/* Tall-iframe 16:9 wrapper that pushes YouTube's top channel/title bar and bottom watermark into hidden letterbox areas without cropping the 16:9 video */}
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden pointer-events-none">
            <div className="relative w-full aspect-video overflow-hidden">
              <div className="absolute inset-x-0 -top-[140px] -bottom-[140px]">
                <div ref={ytContainerRef} className="w-full h-full" />
              </div>
            </div>
          </div>

          {/* Black curtain before playback starts or while paused to prevent any YouTube overlays/suggestions from showing */}
          {(!hasStartedOnce || !isPlaying) && (
            <div className="absolute inset-0 z-10 bg-black/75 backdrop-blur-xs flex items-center justify-center transition-opacity">
              <div className="w-14 h-14 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 flex items-center justify-center text-white backdrop-blur-md transition-transform scale-100 hover:scale-105">
                {!hasStartedOnce ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <svg
                    className="w-6 h-6 translate-x-0.5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M8 5v14l11-7z" />
                  </svg>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Unified Minimal Control Bar: ONLY Play/Pause, Time + Timeline, Volume, and Maximize */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute inset-x-0 bottom-0 z-30 px-2.5 sm:px-3.5 pt-8 pb-2.5 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex items-center gap-1.5 sm:gap-2.5 w-full box-border transition-opacity duration-200 ${
          showControls || !isPlaying ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* 1. Play / Pause */}
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
          className="text-white/90 hover:text-white transition-colors cursor-pointer shrink-0 p-1"
        >
          {isPlaying ? (
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        {/* 2. Time + Timeline Bar */}
        <span className="font-body text-[10px] sm:text-[11px] text-white/90 tabular-nums whitespace-nowrap shrink-0">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        <input
          type="range"
          min={0}
          max={duration || 100}
          step={0.05}
          value={currentTime}
          onChange={handleSeek}
          aria-label={
            lang === 'pt' ? 'Barra de tempo do vídeo' : 'Video timeline'
          }
          className="flex-1 w-full min-w-[36px] h-1 bg-white/30 rounded-lg appearance-none cursor-pointer accent-white hover:accent-[#29ABE2]"
        />

        {/* 3. Volume (Mute/Unmute + Hover Vertical Popup Slider so it never pushes horizontal width) */}
        <div className="relative flex items-center justify-center group/vol shrink-0">
          <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/vol:flex flex-col items-center justify-center px-2 py-2.5 rounded-lg bg-brand-black/90 border border-white/20 backdrop-blur-md shadow-lg">
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              aria-label={lang === 'pt' ? 'Volume' : 'Volume'}
              className="w-16 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer accent-white -rotate-90 my-6"
            />
          </div>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Ativar som' : 'Silenciar'}
            className="text-white/90 hover:text-white transition-colors cursor-pointer p-1"
          >
            {isMuted || volume === 0 ? (
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"
                />
              </svg>
            ) : (
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                />
              </svg>
            )}
          </button>
        </div>

        {/* 4. Maximize / Restore */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMaximize();
          }}
          title={
            isMaximized
              ? lang === 'pt'
                ? 'Restaurar tamanho'
                : 'Restore size'
              : lang === 'pt'
                ? 'Maximizar vídeo'
                : 'Maximize video'
          }
          aria-label={isMaximized ? 'Restaurar tamanho' : 'Maximizar vídeo'}
          className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-brand-black/80 hover:bg-white text-white hover:text-black border border-white/25 flex items-center justify-center backdrop-blur-md transition-all cursor-pointer shrink-0"
        >
          {isMaximized ? (
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25"
              />
            </svg>
          ) : (
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15"
              />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
};
