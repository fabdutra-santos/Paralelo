/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  HERO_SLIDES,
  PROJECTS,
  WORKFLOW_STAGES,
  ProjectCategory,
  ProjectItem,
  Language,
} from './data/projects';
import { ArchVizImage } from './components/ArchVizImage';
import { RenderComparisonSlider } from './components/RenderComparisonSlider';
import { CleanYouTubePlayer } from './components/CleanYouTubePlayer';

const CAMERA_MOTIONS = [
  'animate-kb-zoom-in',
  'animate-kb-pan-right',
  'animate-kb-zoom-out',
  'animate-kb-pan-left',
] as const;

type CameraMotion = (typeof CAMERA_MOTIONS)[number];

export default function App() {
  const [lang, setLang] = useState<Language>('pt');
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('all');
  // 8 Hero slides cycling every 5 seconds with non-repeating random camera motion
  const heroSlides = HERO_SLIDES;

  // Persistent per-slide motion & run counter so outgoing slide keeps its exact motion during fade-out (no jump)
  const [slideState, setSlideState] = useState<{
    index: number;
    motions: CameraMotion[];
    runs: number[];
  }>(() => ({
    index: 0,
    motions: HERO_SLIDES.map(
      (_, i) => CAMERA_MOTIONS[i % CAMERA_MOTIONS.length]
    ),
    runs: HERO_SLIDES.map(() => 0),
  }));

  const heroSlideIndex = slideState.index;
  const heroVideoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  // Lightbox state (project index + gallery image index within that project)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxImageIndex, setLightboxImageIndex] = useState<number>(0);
  const [isMediaMaximized, setIsMediaMaximized] = useState<boolean>(false);
  const lightboxModalRef = useRef<HTMLDivElement | null>(null);

  // Active methodology stage
  const [activeStageIndex, setActiveStageIndex] = useState<number>(0);

  // Contact form state
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formProjectType, setFormProjectType] = useState('');
  const [formRenderCount, setFormRenderCount] = useState('');
  const [formDetails, setFormDetails] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [lastSubmittedSummary, setLastSubmittedSummary] = useState<string>('');
  const [lastSubmittedMailto, setLastSubmittedMailto] = useState<string>('');
  const [emailCopied, setEmailCopied] = useState(false);

  const categoryProjectIds: Record<Exclude<ProjectCategory, 'all'>, number[]> =
    useMemo(
      () => ({
        residential: [1, 2, 3, 5, 6, 7, 8, 9, 10, 12, 13, 14, 17, 18],
        corporate: [4, 11, 15, 16],
        horizontal: [2, 3, 4, 6, 7, 8, 9, 10, 12, 15, 17, 18],
        towers: [1, 5, 11, 13, 14, 16],
        products: [16, 17, 18],
      }),
      []
    );

  const filterCategories: {
    id: ProjectCategory;
    label: string;
    count: string;
  }[] = useMemo(() => {
    const getCount = (catId: ProjectCategory) => {
      if (catId === 'all') return String(PROJECTS.length).padStart(2, '0');
      const allowedIds = categoryProjectIds[catId];
      const total = PROJECTS.filter((p) => allowedIds.includes(p.id)).length;
      return String(total).padStart(2, '0');
    };

    return [
      {
        id: 'all',
        label: lang === 'pt' ? 'Todos' : 'All',
        count: getCount('all'),
      },
      {
        id: 'residential',
        label: lang === 'pt' ? 'Residenciais' : 'Residential',
        count: getCount('residential'),
      },
      {
        id: 'corporate',
        label: lang === 'pt' ? 'Corporativos' : 'Corporate',
        count: getCount('corporate'),
      },
      {
        id: 'horizontal',
        label: lang === 'pt' ? 'Horizontais' : 'Horizontal',
        count: getCount('horizontal'),
      },
      {
        id: 'towers',
        label: lang === 'pt' ? 'Torres' : 'Towers',
        count: getCount('towers'),
      },
      {
        id: 'products',
        label: lang === 'pt' ? 'Protótipos' : 'Prototypes',
        count: getCount('products'),
      },
    ];
  }, [lang, categoryProjectIds]);

  // Filtered projects (matches if project belongs to the selected category)
  const filteredProjects = useMemo(() => {
    if (activeCategory === 'all') return PROJECTS;
    const allowedIds = categoryProjectIds[activeCategory];
    return PROJECTS.filter((p) => allowedIds.includes(p.id));
  }, [activeCategory, categoryProjectIds]);

  // Sync HTML lang attribute and canonical link for SEO
  useEffect(() => {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
    const canonicalUrl = window.location.origin + window.location.pathname;
    let canonicalLink = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]'
    );
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);
  }, [lang]);

  // Navbar scroll handler
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const advanceHeroSlide = useCallback((nextIndex: number) => {
    setSlideState((prev) => {
      if (nextIndex === prev.index) return prev;
      const currentMotion = prev.motions[prev.index];
      const candidates = CAMERA_MOTIONS.filter((m) => m !== currentMotion);
      const nextMotion =
        candidates[Math.floor(Math.random() * candidates.length)];
      const nextMotions = [...prev.motions];
      nextMotions[nextIndex] = nextMotion;
      const nextRuns = [...prev.runs];
      nextRuns[nextIndex] += 1;
      return {
        index: nextIndex,
        motions: nextMotions,
        runs: nextRuns,
      };
    });
  }, []);

  useEffect(() => {
    const activeVideo = heroVideoRefs.current[heroSlideIndex];
    if (activeVideo) {
      activeVideo.currentTime = 0;
      activeVideo.play().catch(() => {});
    }

    const rewindTimeout = setTimeout(() => {
      heroVideoRefs.current.forEach((video, idx) => {
        if (video && idx !== heroSlideIndex) {
          video.pause();
          video.currentTime = 0;
        }
      });
    }, 350);

    return () => clearTimeout(rewindTimeout);
  }, [heroSlideIndex]);

  useEffect(() => {
    const timer = setInterval(() => {
      // Do not cycle hero slides when the user has scrolled down the page
      if (window.scrollY > window.innerHeight * 0.5) return;
      const nextIdx = (heroSlideIndex + 1) % heroSlides.length;
      advanceHeroSlide(nextIdx);
    }, 3000);
    return () => clearInterval(timer);
  }, [heroSlideIndex, heroSlides.length, advanceHeroSlide]);

  const scrollVerifyTimerRef = useRef<number | null>(null);

  const clearScrollVerify = useCallback(() => {
    if (scrollVerifyTimerRef.current !== null) {
      window.clearInterval(scrollVerifyTimerRef.current);
      scrollVerifyTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const handleUserScrollInterrupt = () => clearScrollVerify();
    window.addEventListener('wheel', handleUserScrollInterrupt, {
      passive: true,
    });
    window.addEventListener('touchstart', handleUserScrollInterrupt, {
      passive: true,
    });
    return () => {
      clearScrollVerify();
      window.removeEventListener('wheel', handleUserScrollInterrupt);
      window.removeEventListener('touchstart', handleUserScrollInterrupt);
    };
  }, [clearScrollVerify]);

  // Global media anti-download protection (blocks right-click, drag-save, save/source/devtools shortcuts on media)
  useEffect(() => {
    const isProtectedTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false;
      const tag = target.tagName;
      if (tag === 'IMG' || tag === 'VIDEO') return true;
      return Boolean(
        target.closest(
          '[data-protected-media="true"], #hero, #portfolio, #about, #lightbox-modal'
        )
      );
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isProtectedTarget(e.target)) {
        e.preventDefault();
      }
    };

    const handleDragStart = (e: DragEvent) => {
      if (isProtectedTarget(e.target)) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const hasModifier = e.ctrlKey || e.metaKey;
      if (
        e.key === 'F12' ||
        (hasModifier && (key === 's' || key === 'u')) ||
        (hasModifier && e.shiftKey && (key === 'i' || key === 'j' || key === 'c'))
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const scrollToElementById = useCallback(
    (sectionId: string) => {
      clearScrollVerify();
      if (sectionId === 'hero') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(sectionId);
      if (!el) return;

      const getTargetY = () =>
        Math.max(
          0,
          Math.round(el.getBoundingClientRect().top + window.scrollY)
        );

      let lastTargetY = getTargetY();
      window.scrollTo({ top: lastTargetY, behavior: 'smooth' });

      // Re-verify target position during smooth scroll in case any lazy asset settles
      let checks = 0;
      scrollVerifyTimerRef.current = window.setInterval(() => {
        checks += 1;
        const currentTargetY = getTargetY();
        if (Math.abs(currentTargetY - lastTargetY) > 4) {
          lastTargetY = currentTargetY;
          window.scrollTo({ top: currentTargetY, behavior: 'smooth' });
        }
        if (checks >= 10) {
          clearScrollVerify();
          const finalY = getTargetY();
          if (Math.abs(window.scrollY - finalY) > 6) {
            window.scrollTo({ top: finalY, behavior: 'smooth' });
          }
        }
      }, 120);
    },
    [clearScrollVerify]
  );

  const scrollToSection = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
      e.preventDefault();
      setMobileMenuOpen(false);
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      scrollToElementById(sectionId);
    },
    [scrollToElementById]
  );

  const currentLightboxProject =
    lightboxIndex !== null ? filteredProjects[lightboxIndex] : null;

  const currentProjectGallery = useMemo(() => {
    if (!currentLightboxProject) return [];
    return currentLightboxProject.gallery?.length
      ? currentLightboxProject.gallery
      : [currentLightboxProject.image];
  }, [currentLightboxProject]);

  // Lock body scroll when lightbox is open
  useEffect(() => {
    if (lightboxIndex !== null) {
      document.body.classList.add('overflow-hidden');
    } else {
      document.body.classList.remove('overflow-hidden');
      setLightboxImageIndex(0);
      setIsMediaMaximized(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    }
    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, [lightboxIndex]);

  const toggleMediaMaximize = useCallback(() => {
    setIsMediaMaximized((prev) => {
      const next = !prev;
      if (next) {
        lightboxModalRef.current?.requestFullscreen?.().catch(() => {});
      } else if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsMediaMaximized(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const showNextImage = useCallback(() => {
    if (!currentProjectGallery.length) return;
    setLightboxImageIndex((prev) => (prev + 1) % currentProjectGallery.length);
  }, [currentProjectGallery.length]);

  const showPrevImage = useCallback(() => {
    if (!currentProjectGallery.length) return;
    setLightboxImageIndex(
      (prev) =>
        (prev - 1 + currentProjectGallery.length) %
        currentProjectGallery.length
    );
  }, [currentProjectGallery.length]);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (e.key === 'Escape') {
        if (isMediaMaximized) {
          setIsMediaMaximized(false);
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          }
        } else {
          setLightboxIndex(null);
        }
      }
      if (e.key === 'ArrowRight') showNextImage();
      if (e.key === 'ArrowLeft') showPrevImage();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, isMediaMaximized, showNextImage, showPrevImage]);

  const handleRequestSimilarProject = (project: ProjectItem) => {
    setLightboxIndex(null);
    const typeMap: Record<Exclude<ProjectCategory, 'all'>, string> = {
      residential: 'Casa de Alto Padrão',
      horizontal: 'Residência Horizontal',
      towers: 'Torre Residencial',
      corporate: 'Edifício Comercial',
      products: 'Design de Interiores',
    };
    setFormProjectType(typeMap[project.category]);
    setFormDetails(
      lang === 'pt'
        ? `Referência de mood e acabamento: "${project.title}" (${project.scope}). Gostaria de orçar imagens com padrão similar para nosso lançamento.`
        : `Mood & finish reference: "${project.titleEn}" (${project.scopeEn}). I would like to request a quote for similar visuals for our upcoming launch.`
    );
    scrollToElementById('contact');
  };

  const copyTextToClipboard = useCallback((text: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    } else {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
      } catch {
        // Ignore fallback error
      }
      document.body.removeChild(textArea);
    }
  }, []);

  const handleEmailClick = useCallback(() => {
    copyTextToClipboard('contato@paralelo3d.com');
    setEmailCopied(true);
    setTimeout(() => {
      setEmailCopied(false);
    }, 3000);
  }, [copyTextToClipboard]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const summaryText =
      lang === 'pt'
        ? `Olá Fábio, meu nome é ${formName} (${formEmail}). Gostaria de solicitar orçamento para ${
            formProjectType || 'Empreendimento'
          } (${formRenderCount || 'Quantidade a definir'}). Detalhes: ${
            formDetails || 'A combinar'
          }`
        : `Hello Fábio, my name is ${formName} (${formEmail}). I would like to request a quote for ${
            formProjectType || 'Development'
          } (${formRenderCount || 'Quantity TBD'}). Details: ${
            formDetails || 'To be discussed'
          }`;

    const emailSubject =
      lang === 'pt'
        ? `Solicitação de Proposta — ${formProjectType || 'Novo Projeto'} (${formName})`
        : `Proposal Request — ${formProjectType || 'New Project'} (${formName})`;

    const emailBody =
      lang === 'pt'
        ? [
            'Olá equipe Paralelo 3D,',
            '',
            'Gostaria de solicitar uma proposta comercial com as seguintes informações:',
            '',
            `• Nome: ${formName}`,
            `• E-mail Profissional: ${formEmail}`,
            `• Tipo de Empreendimento: ${formProjectType || 'Não informado'}`,
            `• Quantidade Estimada de Renders: ${formRenderCount || 'Não informada'}`,
            `• Detalhes do Projeto / Links: ${formDetails || 'Não informado'}`,
          ].join('\n')
        : [
            'Hello Paralelo 3D team,',
            '',
            'I would like to request a commercial proposal with the following details:',
            '',
            `• Name: ${formName}`,
            `• Work Email: ${formEmail}`,
            `• Project Typology: ${formProjectType || 'Not specified'}`,
            `• Estimated Number of Renders: ${formRenderCount || 'Not specified'}`,
            `• Project Details / Links: ${formDetails || 'Not specified'}`,
          ].join('\n');

    const mailtoHref = `mailto:contato@paralelo3d.com?subject=${encodeURIComponent(
      emailSubject
    )}&body=${encodeURIComponent(emailBody)}`;

    // Attempt background email delivery via FormSubmit AJAX endpoint
    fetch('https://formsubmit.co/ajax/contato@paralelo3d.com', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _subject: emailSubject,
        Nome: formName,
        Email: formEmail,
        Tipo_de_Empreendimento: formProjectType || 'Não informado',
        Quantidade_de_Renders: formRenderCount || 'Não informada',
        Detalhes: formDetails || 'Não informado',
      }),
    }).catch(() => {});

    // Trigger user's default mail client with all information pre-filled
    const mailLink = document.createElement('a');
    mailLink.href = mailtoHref;
    document.body.appendChild(mailLink);
    mailLink.click();
    document.body.removeChild(mailLink);

    setLastSubmittedSummary(summaryText);
    setLastSubmittedMailto(mailtoHref);
    setFormSubmitted(true);
    setFormName('');
    setFormEmail('');
    setFormProjectType('');
    setFormRenderCount('');
    setFormDetails('');
  };

  const activeHeroProject = heroSlides[heroSlideIndex] || heroSlides[0];

  return (
    <div className="min-h-screen bg-brand-black text-brand-light font-body antialiased selection:bg-white selection:text-black">
      {/* ================= NAVBAR ================= */}
      <header
        id="navbar"
        className={`fixed top-0 left-0 right-0 w-full z-40 py-5 transition-colors duration-300 ${
          isScrolled
            ? 'bg-brand-black/80 backdrop-blur-md'
            : 'bg-gradient-to-b from-brand-black/65 to-transparent'
        }`}
      >
        <div className="w-full max-w-[1600px] mx-auto px-3 md:px-6 flex items-center justify-between gap-8">
          {/* Brand Logo */}
          <a
            href="#hero"
            onClick={(e) => scrollToSection(e, 'hero')}
            onContextMenu={(e) => e.preventDefault()}
            className="inline-flex items-center shrink-0 hover:opacity-90 transition-opacity select-none"
          >
            <img
              src="/assets/aistudio/Logo_Paralelo_febf7854.png"
              alt="PARALELO 3D"
              draggable={false}
              className="h-11 md:h-13 w-auto object-contain pointer-events-none select-none"
            />
          </a>

          {/* Navigation Links + PT/EN Toggle */}
          <div className="hidden md:flex items-center gap-8">
            <nav className="flex items-center gap-8 font-display font-medium uppercase text-[12px] tracking-[0.15em] text-[#D1D5DB]">
              <a
                href="#portfolio"
                onClick={(e) => scrollToSection(e, 'portfolio')}
                className="hover:text-[#FFFFFF] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                {lang === 'pt' ? 'Projetos' : 'Projects'}
              </a>
              <a
                href="#about"
                onClick={(e) => scrollToSection(e, 'about')}
                className="hover:text-[#FFFFFF] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                {lang === 'pt' ? 'Sobre' : 'About'}
              </a>
              <a
                href="#method"
                onClick={(e) => scrollToSection(e, 'method')}
                className="hover:text-[#FFFFFF] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                {lang === 'pt' ? 'Fluxo' : 'Workflow'}
              </a>
              <a
                href="#contact"
                onClick={(e) => scrollToSection(e, 'contact')}
                className="hover:text-[#FFFFFF] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                {lang === 'pt' ? 'Contato' : 'Contact'}
              </a>
            </nav>

            {/* PT / EN Toggle Switch */}
            <div
              role="group"
              aria-label="Selecionar idioma"
              className="inline-flex items-center bg-brand-surface/80 border border-brand-border rounded-lg p-0.5 font-display font-medium text-[11px] tracking-[0.15em]"
            >
              <button
                type="button"
                onClick={() => setLang('pt')}
                className={`px-2.5 py-0.5 rounded-md transition-colors cursor-pointer ${
                  lang === 'pt'
                    ? 'bg-white text-brand-black font-semibold'
                    : 'text-[#D1D5DB] hover:text-white'
                }`}
              >
                PT
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-0.5 rounded-md transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white text-brand-black font-semibold'
                    : 'text-[#D1D5DB] hover:text-white'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          {/* Mobile Controls: PT/EN + Hamburger */}
          <div className="flex md:hidden items-center gap-3">
            <div
              role="group"
              aria-label="Selecionar idioma"
              className="inline-flex items-center bg-brand-surface/80 border border-brand-border rounded-lg p-0.5 font-display font-medium text-[10px] tracking-[0.15em]"
            >
              <button
                type="button"
                onClick={() => setLang('pt')}
                className={`px-2 py-0.5 rounded-md transition-colors ${
                  lang === 'pt'
                    ? 'bg-white text-brand-black font-semibold'
                    : 'text-[#D1D5DB]'
                }`}
              >
                PT
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-0.5 rounded-md transition-colors ${
                  lang === 'en'
                    ? 'bg-white text-brand-black font-semibold'
                    : 'text-[#D1D5DB]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="text-white p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-lg"
              aria-label={mobileMenuOpen ? 'Fechar Menu' : 'Abrir Menu'}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-brand-dark/95 backdrop-blur-xl px-3 py-8 mt-4">
            <div className="flex flex-col gap-5 font-display font-medium uppercase text-[12px] tracking-[0.15em] text-[#D1D5DB]">
              <a
                href="#portfolio"
                onClick={(e) => scrollToSection(e, 'portfolio')}
                className="hover:text-[#FFFFFF] transition-colors"
              >
                {lang === 'pt' ? 'Projetos' : 'Projects'}
              </a>
              <a
                href="#about"
                onClick={(e) => scrollToSection(e, 'about')}
                className="hover:text-[#FFFFFF] transition-colors"
              >
                {lang === 'pt' ? 'Sobre' : 'About'}
              </a>
              <a
                href="#method"
                onClick={(e) => scrollToSection(e, 'method')}
                className="hover:text-[#FFFFFF] transition-colors"
              >
                {lang === 'pt' ? 'Fluxo' : 'Workflow'}
              </a>
              <a
                href="#contact"
                onClick={(e) => scrollToSection(e, 'contact')}
                className="hover:text-[#FFFFFF] transition-colors"
              >
                {lang === 'pt' ? 'Contato' : 'Contact'}
              </a>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* ================= HERO SECTION ================= */}
        <section
          id="hero"
          className="relative h-screen min-h-[680px] w-full overflow-hidden bg-brand-black [overflow-anchor:none]"
        >
          {/* Fullscreen Cinematic Background Slider (08 slides with smooth crossfade and non-repeating random Zoom/Pan) */}
          <div
            data-protected-media="true"
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            className="absolute inset-0 z-0 overflow-hidden select-none"
          >
            {heroSlides.map((slide, idx) => {
              const isActive = idx === heroSlideIndex;
              const isNext = idx === (heroSlideIndex + 1) % heroSlides.length;
              const motionClass =
                slideState.motions[idx] ||
                CAMERA_MOTIONS[idx % CAMERA_MOTIONS.length];
              const runCount = slideState.runs[idx] || 0;
              return (
                <div
                  key={slide.id}
                  className={`absolute inset-0 w-full h-full transition-opacity duration-300 ease-in-out overflow-hidden ${
                    isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  {slide.video ? (
                    <video
                      ref={(el) => {
                        heroVideoRefs.current[idx] = el;
                      }}
                      src={slide.video}
                      poster={slide.image}
                      autoPlay={idx === 0}
                      muted
                      playsInline
                      preload="auto"
                      draggable={false}
                      controlsList="nodownload noplaybackrate noremoteplayback"
                      disablePictureInPicture
                      disableRemotePlayback
                      onContextMenu={(e) => e.preventDefault()}
                      onDragStart={(e) => e.preventDefault()}
                      className="w-full h-full object-cover brightness-[0.82] pointer-events-none select-none"
                    />
                  ) : (
                    <div
                      key={`slide-${idx}-run-${runCount}`}
                      className={`w-full h-full ${motionClass}`}
                    >
                      <ArchVizImage
                        src={slide.image}
                        alt={lang === 'pt' ? slide.title : slide.titleEn}
                        fallbackTitle={lang === 'pt' ? slide.title : slide.titleEn}
                        fallbackSubtitle={
                          lang === 'pt' ? slide.location : slide.locationEn
                        }
                        className="w-full h-full object-cover brightness-[0.82]"
                      />
                    </div>
                  )}
                </div>
              );
            })}
            <div className="absolute inset-0 vignette-overlay" />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-black/90 via-brand-black/20 to-brand-black/35" />
          </div>

          {/* Bottom Container: Left-aligned Hero Copy & Right-aligned Carousel Info (Same Bottom Alignment) */}
          <div className="absolute bottom-8 left-0 right-0 z-10 w-full max-w-[1600px] mx-auto px-3 md:px-6 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            {/* Left-aligned Hero Texts */}
            <div className="max-w-3xl text-left flex flex-col items-start">
              <div className="font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#E5E7EB] mb-3 border-b border-white/20 pb-1.5">
                {lang === 'pt'
                  ? 'VISUALIZAÇÃO ARQUITETÔNICA PARA LANÇAMENTOS IMOBILIÁRIOS'
                  : 'ARCHITECTURAL VISUALIZATION FOR REAL ESTATE LAUNCHES'}
              </div>

              <h1
                className="font-display font-light text-[clamp(2.15rem,4.3vw,3.65rem)] leading-[1.15] text-[#F9FAFB] mb-3.5 tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                {lang === 'pt' ? (
                  <>
                    A <span className="text-[#29ABE2]">arte</span> de
                    materializar o invisível.
                  </>
                ) : (
                  <>
                    The <span className="text-[#29ABE2]">art</span> of
                    materializing the invisible.
                  </>
                )}
              </h1>

              <p className="font-body font-light text-[14px] md:text-[15px] leading-[1.7] text-[#9CA3AF] max-w-2xl">
                {lang === 'pt'
                  ? 'Renders cinematográficos, precisão de iluminação e narrativa visual elaborados para acelerar lançamentos imobiliários de alto padrão.'
                  : 'Cinematic renders, lighting precision, and visual storytelling crafted to accelerate high-end real estate launches.'}
              </p>
            </div>

            {/* Right-aligned Scene Description & 08 Progress Dashes */}
            <div className="flex flex-col items-end text-right shrink-0 self-end">
              {/* Project Name (top line, uppercase, same size as location) & Location (bottom line) */}
              <div className="mb-2.5 grid grid-cols-1 grid-rows-1 justify-items-end">
                {heroSlides.map((slide, idx) => {
                  const isActive = idx === heroSlideIndex;
                  return (
                    <div
                      key={slide.id}
                      className={`col-start-1 row-start-1 text-right transition-opacity duration-300 ease-in-out ${
                        isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                      }`}
                    >
                      <span className="block font-body font-medium uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#29ABE2]">
                        {lang === 'pt' ? slide.title : slide.titleEn}
                      </span>
                      <span className="block font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#9CA3AF] mt-0.5">
                        {lang === 'pt' ? slide.location : slide.locationEn}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* 08 Thinner Progress Dashes (5 seconds each) */}
              <div
                className="flex items-center gap-1.5"
                role="tablist"
                aria-label="Slides em destaque"
              >
                {heroSlides.map((slide, idx) => {
                  const isActive = idx === heroSlideIndex;
                  const isPast = idx < heroSlideIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Slide ${idx + 1}: ${slide.title}`}
                      onClick={() => advanceHeroSlide(idx)}
                      className="group py-1.5 focus:outline-none cursor-pointer"
                    >
                      <div className="w-5 sm:w-7 h-[2px] bg-white/25 rounded-full overflow-hidden relative">
                        {isActive && (
                          <div
                            key={`fill-${heroSlideIndex}`}
                            className="h-full bg-white rounded-full animate-hero-progress"
                          />
                        )}
                        {!isActive && isPast && (
                          <div className="h-full w-full bg-white/60 rounded-full" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ================= PORTFOLIO SECTION ================= */}
        <section
          id="portfolio"
          className="py-24 bg-brand-black border-t border-brand-border/60"
        >
          <div className="w-full max-w-[1600px] mx-auto px-3 md:px-6">
            {/* Section Title (H2) */}
            <div className="border-b border-brand-border pb-4 mb-8">
              <h2 className="font-display font-semibold uppercase text-[13px] md:text-[14px] tracking-[0.2em] text-[#9CA3AF]">
                {lang === 'pt'
                  ? '01. Projetos Selecionados'
                  : '01. Selected Projects'}
              </h2>
            </div>

            {/* Section Lead Statement & Description */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-12 gap-6">
              <p
                className="font-display font-light text-xl sm:text-2xl md:text-3xl text-[#F9FAFB] leading-[1.25] max-w-3xl"
                style={{ textWrap: 'balance' }}
              >
                {lang === 'pt' ? (
                  <>
                    Empreendimentos que se consagram como{' '}
                    <span className="text-[#29ABE2] font-normal">
                      referências
                    </span>{' '}
                    antes mesmo do início das obras
                  </>
                ) : (
                  <>
                    Developments that establish themselves as{' '}
                    <span className="text-[#29ABE2] font-normal">
                      landmarks
                    </span>{' '}
                    even before construction begins
                  </>
                )}
              </p>

              <p className="font-body font-light text-[14px] md:text-[15px] leading-[1.7] text-[#9CA3AF] max-w-md text-right self-end lg:ml-auto">
                {lang === 'pt'
                  ? 'Curadoria dos projetos mais recentes desenvolvidos para incorporadoras, escritórios de arquitetura e arquitetos(as).'
                  : 'Curated selection of recent projects developed for real estate developers, architecture firms, and architects.'}
              </p>
            </div>

            {/* Filter Controls */}
            <div className="flex items-center justify-start mb-10">
              <div
                className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-nowrap items-center justify-center lg:justify-start gap-1.5 w-full lg:w-auto p-1.5 lg:p-1 bg-brand-surface/70 border border-brand-border rounded-lg"
                role="tablist"
                aria-label="Filtrar projetos por categoria"
              >
                {filterCategories.map((cat) => {
                  const isActive = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`max-lg:w-full max-lg:justify-center px-3 md:px-3.5 py-1.5 font-body uppercase text-[10px] md:text-[11px] tracking-[0.1em] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer inline-flex items-baseline ${
                        isActive
                          ? 'bg-white text-black font-medium shadow-sm'
                          : 'text-[#9CA3AF] hover:text-white font-normal'
                      }`}
                    >
                      <span>{cat.label}</span>
                      <sup
                        className={`ml-1 text-[8px] md:text-[9px] font-normal tracking-normal tabular-nums -top-[0.35em] ${
                          isActive ? 'text-black/50' : 'text-[#6B7280]'
                        }`}
                      >
                        {cat.count}
                      </sup>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Portfolio Grid (Permanent Editorial Mosaic) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProjects.map((proj, index) => {
                const displayTitle = lang === 'pt' ? proj.title : proj.titleEn;
                const displayLocation =
                  lang === 'pt' ? proj.location : proj.locationEn;

                const galleryItems = proj.gallery?.length
                  ? proj.gallery
                  : [proj.image];

                let imageCount = 0;
                let videoCount = 0;
                let tourCount = 0;

                galleryItems.forEach((item) => {
                  const isVideoFile = /\.(mp4|webm|mov|ogg)(\?.*)?$/i.test(
                    item
                  );
                  const isVideoLink =
                    /(youtube\.com|youtu\.be|vimeo\.com)/i.test(item);
                  const isExternalEmbed =
                    /^https?:\/\//i.test(item) &&
                    !/\.(jpg|jpeg|png|webp|avif|gif)(\?.*)?$/i.test(item);

                  if (isVideoFile || isVideoLink) {
                    videoCount += 1;
                  } else if (isExternalEmbed) {
                    tourCount += 1;
                  } else {
                    imageCount += 1;
                  }
                });

                const mediaParts: string[] = [];
                if (imageCount > 0) {
                  mediaParts.push(
                    lang === 'pt'
                      ? `${imageCount} ${imageCount === 1 ? 'imagem' : 'imagens'}`
                      : `${imageCount} ${imageCount === 1 ? 'image' : 'images'}`
                  );
                }
                if (videoCount > 0) {
                  mediaParts.push(
                    lang === 'pt'
                      ? `${videoCount} ${videoCount === 1 ? 'vídeo' : 'vídeos'}`
                      : `${videoCount} ${videoCount === 1 ? 'video' : 'videos'}`
                  );
                }
                if (tourCount > 0) {
                  mediaParts.push(
                    lang === 'pt' ? `${tourCount} tour 360°` : `${tourCount} 360° tour`
                  );
                }
                const mediaSummary = mediaParts.join(' · ');

                return (
                  <article
                    key={proj.id}
                    data-protected-media="true"
                    onContextMenu={(e) => e.preventDefault()}
                    onDragStart={(e) => e.preventDefault()}
                    onClick={() => {
                      setLightboxImageIndex(0);
                      setLightboxIndex(index);
                    }}
                    className={`group relative cursor-pointer overflow-hidden rounded-2xl bg-brand-surface border border-brand-border/60 hover:border-white/40 transition-colors duration-300 select-none ${proj.bentoSpan}`}
                  >
                    <div
                      className={`w-full h-full overflow-hidden relative ${
                        proj.bentoSpan.includes('col-span-2')
                          ? 'aspect-[16/10]'
                          : 'aspect-[16/10] md:aspect-auto md:min-h-[320px]'
                      }`}
                    >
                      <ArchVizImage
                        src={proj.thumb}
                        alt={displayTitle}
                        fallbackTitle={displayTitle}
                        fallbackSubtitle={displayLocation}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 brightness-95 group-hover:brightness-100"
                      />

                      {/* Discreet top-left gallery media counter */}
                      {mediaSummary && (
                        <div className="absolute top-3.5 left-4 z-10 pointer-events-none">
                          <span className="font-body font-normal uppercase text-[9px] md:text-[10px] tracking-[0.1em] text-[#D1D5DB]/80 group-hover:text-[#E5E7EB] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] transition-colors">
                            {mediaSummary}
                          </span>
                        </div>
                      )}

                      {/* Hover Overlay: Only Title and Location, matching Hero Carousel style */}
                      <div className="absolute inset-0 bg-gradient-to-t from-brand-black/90 via-brand-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end items-start p-5">
                        <span className="block font-body font-medium uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#29ABE2]">
                          {displayTitle}
                        </span>
                        <span className="block font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#9CA3AF] mt-0.5">
                          {displayLocation}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================= STUDIO / ABOUT SECTION ================= */}
        <section
          id="about"
          className="min-h-screen pt-24 pb-8 flex flex-col justify-between bg-brand-dark border-t border-brand-border/60 relative bg-noise overflow-hidden"
        >
          <div className="w-full max-w-[1600px] mx-auto px-3 md:px-6 flex-1 flex flex-col justify-between gap-6">
            {/* Section Title (H2) */}
            <div className="border-b border-brand-border pb-3">
              <h2 className="font-display font-semibold uppercase text-[13px] md:text-[14px] tracking-[0.2em] text-[#9CA3AF]">
                {lang === 'pt' ? '02. Sobre o Estúdio' : '02. About the Studio'}
              </h2>
            </div>

            {/* Middle Content: Editorial Split + 3 Service Cards */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
                {/* Left Column: Editorial Presentation */}
                <div className="lg:col-span-5 flex flex-col justify-center space-y-3">
                  <div className="space-y-3.5">
                    <h3
                      className="font-display font-light text-2xl sm:text-3xl text-[#F9FAFB] leading-tight"
                      style={{ textWrap: 'balance' }}
                    >
                      {lang === 'pt' ? (
                        <>
                          O{' '}
                          <span className="text-[#29ABE2] font-normal">
                            realismo
                          </span>{' '}
                          a serviço do mercado imobiliário.
                        </>
                      ) : (
                        <>
                          <span className="text-[#29ABE2] font-normal">
                            Realism
                          </span>{' '}
                          at the service of the real estate market.
                        </>
                      )}
                    </h3>
                    <div className="w-12 h-px bg-white/30 my-2.5" />
                    <p className="font-body font-light text-[14px] md:text-[15px] leading-[1.65] text-[#9CA3AF]">
                      {lang === 'pt'
                        ? 'A Paralelo nasceu para dar forma àquilo que os olhos ainda não podem ver: o sentimento de pertencimento a um novo espaço.'
                        : 'Paralelo was born to give shape to what the eyes cannot yet see: the sense of belonging to a new space.'}
                    </p>
                    <p className="font-body font-light text-[14px] md:text-[15px] leading-[1.65] text-[#9CA3AF]">
                      {lang === 'pt'
                        ? 'Com 12 anos de atuação como estúdio e uma trajetória construída sobre mais de 20 anos de experiência em visualização arquitetônica, olhamos para cada projeto através das lentes da arte e da luz. Criamos narrativas visuais cinematográficas que vão além da representação do espaço construído, revelando a alma, o design e a atmosfera que transformam arquitetura em desejo.'
                        : 'With 12 years operating as a studio and a trajectory built upon more than 20 years of experience in architectural visualization, we look at every project through the lenses of art and light. We create cinematic visual narratives that go beyond representing built space, revealing the soul, design, and atmosphere that transform architecture into desire.'}
                    </p>
                  </div>
                </div>

                {/* Right Column: Clean Head08 Showcase */}
                <div className="lg:col-span-7">
                  <RenderComparisonSlider lang={lang} />
                </div>
              </div>

              {/* 3 Service Pillars Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
                <div className="px-6 py-4.5 rounded-xl bg-brand-surface/40 border border-brand-border/60 hover:border-white/25 transition-colors duration-200 overflow-hidden">
                  <h4 className="font-display font-medium text-[15px] md:text-[17px] text-[#F3F4F6] mb-1">
                    {lang === 'pt' ? 'Imagens' : 'Images'}
                  </h4>
                  <p className="font-body font-light text-[12px] xl:text-[13px] leading-[1.5] text-[#9CA3AF] lg:whitespace-nowrap">
                    {lang === 'pt'
                      ? 'Fachadas imponentes, áreas comuns, interiores e plantas humanizadas.'
                      : 'Striking facades, common areas, interiors, and humanized floor plans.'}
                  </p>
                </div>

                <div className="px-6 py-4.5 rounded-xl bg-brand-surface/40 border border-brand-border/60 hover:border-white/25 transition-colors duration-200 overflow-hidden">
                  <h4 className="font-display font-medium text-[15px] md:text-[17px] text-[#F3F4F6] mb-1">
                    {lang === 'pt' ? 'Filmes' : 'Films'}
                  </h4>
                  <p className="font-body font-light text-[12px] xl:text-[13px] leading-[1.5] text-[#9CA3AF] lg:whitespace-nowrap">
                    {lang === 'pt'
                      ? 'Animações que exploram o empreendimento em movimento.'
                      : 'Animations that explore the development in motion.'}
                  </p>
                </div>

                <div className="px-6 py-4.5 rounded-xl bg-brand-surface/40 border border-brand-border/60 hover:border-white/25 transition-colors duration-200 overflow-hidden">
                  <h4 className="font-display font-medium text-[15px] md:text-[17px] text-[#F3F4F6] mb-1">
                    {lang === 'pt' ? 'Tour Imersivo' : 'Immersive Tour'}
                  </h4>
                  <p className="font-body font-light text-[12px] xl:text-[13px] leading-[1.5] text-[#9CA3AF] lg:whitespace-nowrap">
                    {lang === 'pt'
                      ? 'Imersão 360º para explorar e sentir o projeto antes da obra.'
                      : '360º immersion to explore and experience the project before construction.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Full-Width Quantitative Rigor / Proof Row Below the Split */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5 border-t border-brand-border">
              <div className="text-left sm:justify-self-start">
                <span className="block font-display text-2xl sm:text-3xl font-light text-[#F9FAFB] tabular-nums">
                  {lang === 'pt' ? '+20 Anos' : '+20 Years'}
                </span>
                <span className="font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#6B7280] mt-1 block">
                  {lang === 'pt'
                    ? 'Experiência em ArchViz'
                    : 'ArchViz Experience'}
                </span>
              </div>
              <div className="sm:text-center sm:justify-self-center">
                <span className="block font-display text-2xl sm:text-3xl font-light text-[#F9FAFB] tabular-nums">
                  +1000 Renders
                </span>
                <span className="font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#6B7280] mt-1 block">
                  {lang === 'pt' ? 'Imagens Entregues' : 'Images Delivered'}
                </span>
              </div>
              <div className="sm:text-right sm:justify-self-end">
                <span className="block font-display text-2xl sm:text-3xl font-light text-[#F9FAFB] tabular-nums">
                  {lang === 'pt' ? '100% No Prazo' : '100% On Time'}
                </span>
                <span className="font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#6B7280] mt-1 block">
                  {lang === 'pt'
                    ? 'Cronograma Validado em 4 Etapas'
                    : 'Validated 4-Stage Launch Schedule'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ================= METHODOLOGY SECTION ================= */}
        <section
          id="method"
          className="min-h-screen pt-24 pb-8 flex flex-col justify-between bg-brand-black border-t border-brand-border/60 overflow-hidden"
        >
          <div className="w-full max-w-[1600px] mx-auto px-3 md:px-6 flex-1 flex flex-col justify-between gap-6">
            <div>
              {/* Section Title (H2) */}
              <div className="border-b border-brand-border pb-3 mb-6">
                <h2 className="font-display font-semibold uppercase text-[13px] md:text-[14px] tracking-[0.2em] text-[#9CA3AF]">
                  {lang === 'pt'
                    ? '03. Fluxo de Trabalho'
                    : '03. Studio Workflow'}
                </h2>
              </div>

              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <p
                  className="font-display font-light text-xl sm:text-2xl md:text-3xl text-[#F9FAFB] leading-[1.25] max-w-3xl"
                  style={{ textWrap: 'balance' }}
                >
                  {lang === 'pt' ? (
                    <>
                      A transparência no{' '}
                      <span className="text-[#29ABE2] font-normal">
                        processo
                      </span>{' '}
                      e a pontualidade na entrega
                    </>
                  ) : (
                    <>
                      Transparency in the{' '}
                      <span className="text-[#29ABE2] font-normal">
                        process
                      </span>{' '}
                      and punctuality in delivery
                    </>
                  )}
                </p>
                <p className="font-body font-light text-[14px] md:text-[15px] leading-[1.7] text-[#9CA3AF] max-w-md text-right self-end md:ml-auto">
                  {lang === 'pt'
                    ? 'Garantia de alinhamento com a equipe de arquitetura e marketing imobiliário em cada fase do projeto.'
                    : 'Guaranteed alignment with architecture and real estate marketing teams at every stage of the project.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 my-auto py-2">
              {WORKFLOW_STAGES.map((stage, idx) => {
                const isSelected = activeStageIndex === idx;
                return (
                  <div
                    key={stage.step}
                    onClick={() => setActiveStageIndex(idx)}
                    className={`min-h-[240px] lg:min-h-[clamp(240px,34vh,350px)] p-6 lg:p-8 rounded-2xl cursor-pointer transition-colors duration-200 border flex flex-col justify-start ${
                      isSelected
                        ? 'bg-brand-surface border-white/40'
                        : 'bg-brand-surface/40 border-brand-border/60 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-6 font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em]">
                      <span className="text-[#6B7280] tabular-nums">
                        {lang === 'pt'
                          ? `ETAPA ${stage.step}`
                          : `STAGE ${stage.step}`}
                      </span>
                    </div>
                    <h3 className="font-display font-medium text-[16px] md:text-[19px] text-[#F3F4F6] mb-4">
                      {lang === 'pt' ? stage.title : stage.titleEn}
                    </h3>
                    <p className="font-body font-light text-[14px] md:text-[15px] leading-[1.7] text-[#9CA3AF]">
                      {lang === 'pt'
                        ? stage.description
                        : stage.descriptionEn}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Section Footer with thin divider line */}
            <div className="border-t border-brand-border pt-5">
              <p className="font-body font-light text-[14px] md:text-[15px] leading-[1.7] text-[#9CA3AF] w-full text-center">
                {lang === 'pt' ? (
                  <>
                    <span className="block">
                      Cada projeto segue um fluxo transparente, estruturado e
                      colaborativo, assegurando que cada decisão estética
                      respeite o conceito original.
                    </span>
                    <span className="block">
                      O resultado combina excelência visual, previsibilidade de
                      prazos e absoluta tranquilidade do primeiro alinhamento à
                      imagem definitiva.
                    </span>
                  </>
                ) : (
                  <>
                    <span className="block">
                      Every project follows a transparent, structured, and
                      collaborative workflow, ensuring that each aesthetic
                      decision respects the original concept.
                    </span>
                    <span className="block">
                      The result combines visual excellence, schedule
                      predictability, and complete peace of mind from the first
                      alignment to the final image.
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
        </section>

        {/* ================= CONTACT / CTA SECTION ================= */}
        <section
          id="contact"
          className="py-24 bg-brand-dark border-t border-brand-border/60 relative"
        >
          <div className="w-full max-w-[1600px] mx-auto px-3 md:px-6">
            {/* Section Title (H2) */}
            <div className="border-b border-brand-border pb-4 mb-12">
              <h2 className="font-display font-semibold uppercase text-[13px] md:text-[14px] tracking-[0.2em] text-[#9CA3AF]">
                {lang === 'pt' ? '04. Vamos Conversar' : '04. Get in Touch'}
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              {/* Left: Contact Information */}
              <div className="lg:col-span-5 space-y-6">
                <h3
                  className="font-display font-light text-2xl sm:text-3xl md:text-4xl text-[#F9FAFB] leading-tight"
                  style={{ textWrap: 'balance' }}
                >
                  {lang === 'pt' ? (
                    <>
                      Vamos{' '}
                      <span className="text-[#29ABE2] font-normal">
                        valorizar
                      </span>{' '}
                      seu próximo lançamento?
                    </>
                  ) : (
                    <>
                      Ready to{' '}
                      <span className="text-[#29ABE2] font-normal">
                        elevate
                      </span>{' '}
                      your next real estate launch?
                    </>
                  )}
                </h3>
                <p className="font-body font-light text-[14px] md:text-[15px] leading-[1.7] text-[#9CA3AF]">
                  {lang === 'pt'
                    ? 'Envie o escopo do seu projeto arquitetônico para receber uma proposta personalizada de prazos e valores.'
                    : 'Share the scope of your architectural project to receive a tailored proposal with timeline and pricing.'}
                </p>

                <div className="pt-4 divide-y divide-brand-border border-b border-brand-border font-body font-normal text-[10px] md:text-[11px] tracking-[0.1em] text-[#6B7280]">
                  <div className="flex items-center justify-between py-4 gap-4">
                    <span className="uppercase">
                      {lang === 'pt' ? 'E-MAIL' : 'EMAIL'}
                    </span>
                    <a
                      href="mailto:contato@paralelo3d.com"
                      onClick={handleEmailClick}
                      title={
                        lang === 'pt'
                          ? 'Clique para abrir seu cliente de e-mail e copiar o endereço'
                          : 'Click to open your email client and copy the address'
                      }
                      className="lowercase text-[#6B7280] hover:text-[#9CA3AF] transition-colors inline-flex items-center gap-2"
                    >
                      <span>contato@paralelo3d.com</span>
                      {emailCopied && (
                        <span className="uppercase text-[9px] tracking-[0.08em] text-[#29ABE2] font-medium">
                          {lang === 'pt' ? '✓ copiado' : '✓ copied'}
                        </span>
                      )}
                    </a>
                  </div>

                  <div className="flex items-center justify-between py-4 gap-4">
                    <span className="uppercase">WHATSAPP</span>
                    <a
                      href="https://wa.me/5581988685151?text=Ol%C3%A1%20F%C3%A1bio,%20gostaria%20de%20conversar%20sobre%20um%20novo%20projeto."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#6B7280] hover:text-[#9CA3AF] transition-colors tabular-nums"
                    >
                      +55 81 98868-5151
                    </a>
                  </div>

                  <div className="flex items-center justify-between py-4 gap-4">
                    <span className="uppercase">
                      {lang === 'pt' ? 'ESTÚDIO' : 'STUDIO'}
                    </span>
                    <span className="text-right">
                      {lang === 'pt'
                        ? 'Recife · PE · Brasil'
                        : 'Recife · PE · Brazil'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-4 gap-4">
                    <span className="uppercase">
                      {lang === 'pt' ? 'DIREÇÃO CRIATIVA' : 'CREATIVE DIRECTION'}
                    </span>
                    <span className="text-right">
                      {lang === 'pt'
                        ? 'Fábio Dutra · Arquiteto & Artista 3D'
                        : 'Fábio Dutra · Architect & 3D Artist'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Modern Direct Briefing Form */}
              <div className="lg:col-span-7 bg-brand-surface/70 p-7 sm:p-9 rounded-2xl border border-brand-border">
                <form onSubmit={handleFormSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="name-input"
                        className="block font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#6B7280] mb-2"
                      >
                        {lang === 'pt' ? 'Seu Nome *' : 'Your Name *'}
                      </label>
                      <input
                        id="name-input"
                        type="text"
                        required
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        className="w-full bg-brand-black/50 border border-brand-border rounded-lg px-4 py-2.5 text-[14px] text-[#E5E7EB] placeholder:text-white/20 placeholder:font-light focus:outline-none focus:border-white/50 transition-colors"
                        placeholder={
                          lang === 'pt' ? 'Ex: Roberto Silva' : 'e.g. John Smith'
                        }
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="email-input"
                        className="block font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#6B7280] mb-2"
                      >
                        {lang === 'pt'
                          ? 'E-mail Profissional *'
                          : 'Work Email *'}
                      </label>
                      <input
                        id="email-input"
                        type="email"
                        required
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        className="w-full bg-brand-black/50 border border-brand-border rounded-lg px-4 py-2.5 text-[14px] text-[#E5E7EB] placeholder:text-white/20 placeholder:font-light focus:outline-none focus:border-white/50 transition-colors"
                        placeholder="roberto@incorporadora.com"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="type-input"
                        className="block font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#6B7280] mb-2"
                      >
                        {lang === 'pt'
                          ? 'Tipo de Empreendimento'
                          : 'Project Typology'}
                      </label>
                      <input
                        id="type-input"
                        type="text"
                        value={formProjectType}
                        onChange={(e) => setFormProjectType(e.target.value)}
                        className="w-full bg-brand-black/50 border border-brand-border rounded-lg px-4 py-2.5 text-[14px] text-[#E5E7EB] placeholder:text-white/20 placeholder:font-light focus:outline-none focus:border-white/50 transition-colors"
                        placeholder={
                          lang === 'pt'
                            ? 'Ex: Torre Residencial, Condomínio...'
                            : 'e.g. Residential Tower, Condominium...'
                        }
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="count-input"
                        className="block font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#6B7280] mb-2"
                      >
                        {lang === 'pt'
                          ? 'Quantidade Estimada de Renders'
                          : 'Estimated Number of Renders'}
                      </label>
                      <input
                        id="count-input"
                        type="text"
                        value={formRenderCount}
                        onChange={(e) => setFormRenderCount(e.target.value)}
                        className="w-full bg-brand-black/50 border border-brand-border rounded-lg px-4 py-2.5 text-[14px] text-[#E5E7EB] placeholder:text-white/20 placeholder:font-light focus:outline-none focus:border-white/50 transition-colors"
                        placeholder={
                          lang === 'pt'
                            ? 'Ex: 4 a 8 imagens, filme...'
                            : 'e.g. 4 to 8 images, film...'
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="details-textarea"
                      className="block font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#6B7280] mb-2"
                    >
                      {lang === 'pt'
                        ? 'Detalhes do Projeto & Link (Drive / WeTransfer opcional)'
                        : 'Project Details & Link (Drive / WeTransfer optional)'}
                    </label>
                    <textarea
                      id="details-textarea"
                      rows={4}
                      value={formDetails}
                      onChange={(e) => setFormDetails(e.target.value)}
                      className="w-full bg-brand-black/50 border border-brand-border rounded-lg px-4 py-2.5 text-[14px] text-[#E5E7EB] placeholder:text-white/20 placeholder:font-light focus:outline-none focus:border-white/50 transition-colors resize-none"
                      placeholder={
                        lang === 'pt'
                          ? 'Conte brevemente sobre o projeto, prazos de lançamento ou cole um link com plantas/referências...'
                          : 'Briefly describe the project, launch schedule, or paste a link with CAD files/references...'
                      }
                    />
                  </div>

                  {/* Success feedback container */}
                  {formSubmitted && (
                    <div className="p-4 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">
                          {lang === 'pt'
                            ? '✓ Solicitação preparada para contato@paralelo3d.com!'
                            : '✓ Proposal request prepared for contato@paralelo3d.com!'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setFormSubmitted(false)}
                          className="text-emerald-400 hover:text-white text-[11px] uppercase tracking-wider"
                        >
                          {lang === 'pt' ? 'Fechar' : 'Close'}
                        </button>
                      </div>
                      {lastSubmittedSummary && (
                        <div className="pt-2 border-t border-emerald-500/20 flex flex-wrap items-center justify-between gap-3">
                          {lastSubmittedMailto && (
                            <a
                              href={lastSubmittedMailto}
                              className="underline font-semibold text-white hover:text-emerald-200"
                            >
                              {lang === 'pt'
                                ? 'Abrir no cliente de e-mail ↗'
                                : 'Open in email client ↗'}
                            </a>
                          )}
                          <a
                            href={`https://wa.me/5581988685151?text=${encodeURIComponent(
                              lastSubmittedSummary
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline font-semibold text-white hover:text-emerald-200"
                          >
                            {lang === 'pt'
                              ? 'Enviar também no WhatsApp ↗'
                              : 'Send via WhatsApp too ↗'}
                          </a>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center gap-5 pt-2">
                    <button
                      type="submit"
                      className="px-7 py-3.5 bg-[#F3F4F6] hover:bg-white text-brand-black font-display font-medium text-[13px] rounded-lg transition-colors duration-200 cursor-pointer inline-flex items-center justify-center gap-3 shrink-0"
                    >
                      <span>
                        {lang === 'pt'
                          ? 'Solicitar Proposta'
                          : 'Request Proposal'}
                      </span>
                      <span aria-hidden="true" className="text-base leading-none">
                        →
                      </span>
                    </button>

                    <p className="font-body font-light text-[12px] md:text-[13px] leading-[1.5] text-[#6B7280]">
                      {lang === 'pt'
                        ? 'Retornaremos por e-mail. Você também pode seguir o atendimento pelo WhatsApp.'
                        : 'We will get back to you by email. You can also continue via WhatsApp.'}
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="py-10 bg-brand-black border-t border-brand-border/40 font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#6B7280]">
        <div className="w-full max-w-[1600px] mx-auto px-3 md:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 text-left text-[#6B7280]">
            <p className="text-[#6B7280]">
              {lang === 'pt'
                ? 'ESTÚDIO DE VISUALIZAÇÃO PARA LANÇAMENTOS IMOBILIÁRIOS - RECIFE/PE BRASIL'
                : 'ARCHITECTURAL VISUALIZATION STUDIO FOR REAL ESTATE LAUNCHES - RECIFE/PE BRAZIL'}
            </p>
            <p className="text-[#6B7280]">
              &copy;{' '}
              {lang === 'pt'
                ? '2026 PARALELO ARQUITETURA DIGITAL - TODOS OS DIREITOS RESERVADOS - '
                : '2026 PARALELO DIGITAL ARCHITECTURE - ALL RIGHTS RESERVED - '}
              <a
                href="https://www.instagram.com/paralelo_3d/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#6B7280] hover:text-[#9CA3AF] transition-colors"
              >
                INSTAGRAM
              </a>
              {' - '}
              <a
                href="#hero"
                onClick={(e) => scrollToSection(e, 'hero')}
                className="inline-flex items-center gap-1 text-[#6B7280] hover:text-[#9CA3AF] transition-colors"
              >
                <span>{lang === 'pt' ? 'TOPO' : 'TOP'}</span>
                <span aria-hidden="true">↑</span>
              </a>
            </p>
          </div>

          <div
            onContextMenu={(e) => e.preventDefault()}
            className="inline-flex items-center shrink-0 md:ml-auto select-none"
          >
            <img
              src="/assets/aistudio/Logo_Paralelo_febf7854.png"
              alt="PARALELO 3D"
              draggable={false}
              className="h-11 md:h-13 w-auto object-contain pointer-events-none select-none"
            />
          </div>
        </div>
      </footer>

      {/* ================= FLOATING WHATSAPP BUTTON ================= */}
      <div className="fixed top-20 md:top-21 inset-x-0 z-40 pointer-events-none">
        <div className="w-full max-w-[1600px] mx-auto px-3 md:px-6 flex justify-end">
          <a
            href="https://wa.me/5581988685151?text=Ol%C3%A1%20F%C3%A1bio,%20gostaria%20de%20conversar%20sobre%20um%20novo%20projeto."
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Conversar no WhatsApp"
            className="pointer-events-auto w-10 h-10 rounded-lg bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-lg hover:scale-105 transition-all duration-200 flex items-center justify-center"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.007c.106.005.249-.04.39.299.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86.173.086.275.072.376-.044.101-.116.433-.506.549-.68.116-.173.231-.144.39-.086s1.011.477 1.184.564.289.13.332.202c.043.073.043.419-.101.824z" />
            </svg>
          </a>
        </div>
      </div>

      {/* ================= LIGHTBOX MODAL ================= */}
      {currentLightboxProject && lightboxIndex !== null && (
        <div
          id="lightbox-modal"
          ref={lightboxModalRef}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              if (isMediaMaximized) {
                toggleMediaMaximize();
              } else {
                setLightboxIndex(null);
              }
            }
          }}
          className={`fixed inset-0 z-50 bg-brand-black/95 backdrop-blur-2xl flex flex-col justify-between transition-opacity duration-200 ${
            isMediaMaximized ? 'p-0' : 'p-3 md:p-6'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={currentLightboxProject.title}
        >
          {/* Top bar: Title & Close */}
          <div
            className={`items-center justify-between border-b border-brand-border/60 pb-4 w-full max-w-[1600px] mx-auto gap-4 ${
              isMediaMaximized ? 'hidden' : 'flex'
            }`}
          >
            <div>
              <div className="flex items-center gap-2 font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em]">
                <span className="text-[#6B7280]">
                  {lang === 'pt'
                    ? currentLightboxProject.categoryLabel
                    : currentLightboxProject.categoryLabelEn}
                </span>
                <span aria-hidden="true" className="text-[#6B7280]">
                  ·
                </span>
                <span className="text-[#E5E7EB]">
                  {currentLightboxProject.year}
                </span>
              </div>
              <h3 className="font-display font-medium uppercase text-[16px] md:text-[19px] text-[#F3F4F6]">
                {lang === 'pt'
                  ? currentLightboxProject.title
                  : currentLightboxProject.titleEn}
              </h3>
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              <span className="font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] text-[#E5E7EB] tabular-nums whitespace-nowrap shrink-0">
                {lightboxImageIndex + 1} / {currentProjectGallery.length}
              </span>

              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="w-9 h-9 rounded-full border border-white/20 hover:border-white text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Center Stage: High Resolution Project Gallery Image & Navigation Arrows */}
          <div
            className={`relative flex-1 flex flex-col items-center justify-center overflow-hidden ${
              isMediaMaximized ? 'my-0 gap-0' : 'my-3 gap-4'
            }`}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                if (isMediaMaximized) {
                  toggleMediaMaximize();
                } else {
                  setLightboxIndex(null);
                }
              }
            }}
          >
            {/* Left Arrow */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                showPrevImage();
              }}
              className="absolute left-2 md:left-6 z-20 w-10 h-10 rounded-full bg-brand-surface/80 hover:bg-white text-white hover:text-black border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Imagem Anterior"
            >
              &#10094;
            </button>

            {/* Image, Video, or 360/Embed */}
            <div
              className={`relative w-full max-w-full flex items-center justify-center ${
                isMediaMaximized
                  ? 'h-screen max-h-screen'
                  : 'flex-1 min-h-0 max-h-[52vh] sm:max-h-[60vh] md:max-h-[64vh]'
              }`}
            >
              {(() => {
                const currentMedia =
                  currentProjectGallery[lightboxImageIndex] ||
                  currentLightboxProject.image;
                const isVideo = /\.(mp4|webm|mov|ogg)(\?.*)?$/i.test(
                  currentMedia
                );
                const ytMatch =
                  /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i.exec(
                    currentMedia
                  );
                const isEmbed =
                  !ytMatch &&
                  /^https?:\/\//i.test(currentMedia) &&
                  !/\.(jpg|jpeg|png|webp|avif|gif)(\?.*)?$/i.test(currentMedia);

                if (ytMatch || isVideo) {
                  return (
                    <CleanYouTubePlayer
                      key={`${currentLightboxProject.id}-${lightboxImageIndex}`}
                      videoId={ytMatch ? ytMatch[1] : undefined}
                      src={isVideo ? currentMedia : undefined}
                      isMaximized={isMediaMaximized}
                      onToggleMaximize={toggleMediaMaximize}
                      lang={lang}
                    />
                  );
                }

                if (isEmbed) {
                  return (
                    <div
                      className={`relative flex items-center justify-center group/media ${
                        isMediaMaximized
                          ? 'w-screen h-screen'
                          : 'h-full max-h-[48vh] sm:max-h-[58vh] md:max-h-[64vh] w-[min(92vw,calc(64vh*1.6))] max-w-full'
                      }`}
                    >
                      <iframe
                        key={`${currentLightboxProject.id}-${lightboxImageIndex}`}
                        src={currentMedia}
                        title={`${currentLightboxProject.title} - ${lightboxImageIndex + 1}`}
                        className={`w-full h-full shadow-2xl bg-black ${
                          isMediaMaximized
                            ? 'rounded-none border-0'
                            : 'rounded-lg border border-brand-border/60'
                        }`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; vr; fullscreen"
                        allowFullScreen
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleMediaMaximize();
                        }}
                        title={
                          isMediaMaximized
                            ? lang === 'pt'
                              ? 'Restaurar tamanho'
                              : 'Restore size'
                            : lang === 'pt'
                              ? 'Maximizar'
                              : 'Maximize'
                        }
                        aria-label={
                          isMediaMaximized ? 'Restaurar tamanho' : 'Maximizar'
                        }
                        className="absolute bottom-3 right-3 z-30 w-9 h-9 rounded-lg bg-brand-black/80 hover:bg-white text-white hover:text-black border border-white/25 flex items-center justify-center backdrop-blur-md shadow-lg transition-all cursor-pointer"
                      >
                        {isMediaMaximized ? (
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
                              d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25"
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
                              d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15"
                            />
                          </svg>
                        )}
                      </button>
                    </div>
                  );
                }

                return (
                  <div
                    data-protected-media="true"
                    onContextMenu={(e) => e.preventDefault()}
                    onDragStart={(e) => e.preventDefault()}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      toggleMediaMaximize();
                    }}
                    className={`relative inline-flex items-center justify-center group/media select-none ${
                      isMediaMaximized
                        ? 'w-screen h-screen'
                        : 'max-h-full max-w-full'
                    }`}
                  >
                    <ArchVizImage
                      key={`${currentLightboxProject.id}-${lightboxImageIndex}`}
                      src={currentMedia}
                      alt={`${currentLightboxProject.title} - ${lightboxImageIndex + 1}`}
                      fallbackTitle={currentLightboxProject.title}
                      fallbackSubtitle={currentLightboxProject.location}
                      className={`w-auto max-w-full object-contain shadow-2xl transition-all duration-300 ${
                        isMediaMaximized
                          ? 'h-screen max-h-screen rounded-none'
                          : 'max-h-[48vh] sm:max-h-[58vh] md:h-[64vh] md:max-h-[64vh] rounded-lg'
                      }`}
                    />
                    <div
                      className="absolute inset-0 z-20"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMediaMaximize();
                      }}
                      title={
                        isMediaMaximized
                          ? lang === 'pt'
                            ? 'Restaurar tamanho'
                            : 'Restore size'
                          : lang === 'pt'
                            ? 'Maximizar imagem'
                            : 'Maximize image'
                      }
                      aria-label={
                        isMediaMaximized
                          ? 'Restaurar tamanho'
                          : 'Maximizar imagem'
                      }
                      className="absolute bottom-3 right-3 z-30 w-9 h-9 rounded-lg bg-brand-black/80 hover:bg-white text-white hover:text-black border border-white/25 flex items-center justify-center backdrop-blur-md shadow-lg transition-all cursor-pointer"
                    >
                      {isMediaMaximized ? (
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
                            d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25"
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
                            d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15"
                          />
                        </svg>
                      )}
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Project Gallery Thumbnail Strip */}
            <div
              className={`shrink-0 items-center gap-2 z-20 max-w-full overflow-x-auto px-4 py-1.5 scroll-smooth ${
                isMediaMaximized ? 'hidden' : 'flex'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {currentProjectGallery.map((imgUrl, idx) => {
                const isSelectedImg = idx === lightboxImageIndex;
                const isVideoThumb =
                  /\.(mp4|webm|mov|ogg)(\?.*)?$/i.test(imgUrl) ||
                  /(youtube\.com|youtu\.be|vimeo\.com)/i.test(imgUrl);
                const isEmbedThumb =
                  !isVideoThumb &&
                  /^https?:\/\//i.test(imgUrl) &&
                  !/\.(jpg|jpeg|png|webp|avif|gif)(\?.*)?$/i.test(imgUrl);

                return (
                  <button
                    key={idx}
                    ref={(el) => {
                      if (isSelectedImg && el) {
                        el.scrollIntoView({
                          behavior: 'smooth',
                          block: 'nearest',
                          inline: 'center',
                        });
                      }
                    }}
                    type="button"
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={() => setLightboxImageIndex(idx)}
                    className={`relative w-14 h-9 sm:w-18 sm:h-11 rounded overflow-hidden border transition-all cursor-pointer shrink-0 select-none ${
                      isSelectedImg
                        ? 'border-[#29ABE2] opacity-100 scale-105'
                        : 'border-white/20 opacity-50 hover:opacity-85'
                    }`}
                    aria-label={`Ver item ${idx + 1} de ${currentProjectGallery.length}`}
                  >
                    {isVideoThumb ? (
                      <div className="w-full h-full bg-brand-surface flex flex-col items-center justify-center text-[#29ABE2] text-[9px] font-display tracking-wider uppercase">
                        <span>▶</span>
                        <span>Vídeo</span>
                      </div>
                    ) : isEmbedThumb ? (
                      <div className="w-full h-full bg-brand-surface flex flex-col items-center justify-center text-[#29ABE2] text-[9px] font-display tracking-wider uppercase">
                        <span>360°</span>
                      </div>
                    ) : (
                      <img
                        src={imgUrl}
                        alt=""
                        draggable={false}
                        className="w-full h-full object-cover pointer-events-none select-none"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Right Arrow */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                showNextImage();
              }}
              className="absolute right-2 md:right-6 z-20 w-10 h-10 rounded-full bg-brand-surface/80 hover:bg-white text-white hover:text-black border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Próxima Imagem"
            >
              &#10095;
            </button>
          </div>

          {/* Bottom bar: Local (Left), Request Quote Button (Center), Navigation Info (Right) */}
          <div
            className={`w-full max-w-[1600px] mx-auto border-t border-brand-border/60 pt-4 grid-cols-1 md:grid-cols-3 items-center gap-4 font-body font-normal uppercase text-[10px] md:text-[11px] tracking-[0.1em] ${
              isMediaMaximized ? 'hidden' : 'grid'
            }`}
          >
            {/* Left: Local */}
            <div className="justify-self-start text-left">
              <span className="block text-[#6B7280]">
                {lang === 'pt' ? 'Local' : 'Location'}
              </span>
              <span className="text-[#E5E7EB] mt-0.5 block">
                {lang === 'pt'
                  ? currentLightboxProject.location
                  : currentLightboxProject.locationEn}
              </span>
            </div>

            {/* Center: Request Similar Quote Button */}
            <div className="justify-self-center">
              <button
                type="button"
                onClick={() =>
                  handleRequestSimilarProject(currentLightboxProject)
                }
                className="px-4 py-2 bg-white text-black hover:bg-neutral-200 font-display font-medium uppercase text-[11px] tracking-[0.15em] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {lang === 'pt'
                  ? 'Orçar Projeto Similar ↗'
                  : 'Request Similar Quote ↗'}
              </button>
            </div>

            {/* Right: Navigation instructions */}
            <div className="justify-self-end text-right w-full md:w-auto">
              <span className="text-[#6B7280]">
                {lang === 'pt'
                  ? '[←] [→] navegar · [ESC] fechar'
                  : '[←] [→] navigate · [ESC] close'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
