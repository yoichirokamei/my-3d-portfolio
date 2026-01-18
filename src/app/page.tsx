"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
  PanInfo,
} from "framer-motion";
import {
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from "lucide-react";
import logoImage from "./logo_yoko_black.png";
import { supabase, Tool } from "@/lib/supabase";

// ============================================
// Hook: useMediaQuery
// ============================================
function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    setMatches(media.matches);

    const listener = (e: MediaQueryListEvent) => setMatches(e.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [query]);

  return matches;
}

// ============================================
// Hook: useTools (Supabase data fetching)
// ============================================
function useTools() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTools() {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("tools")
          .select("*")
          .order("display_order", { ascending: true });

        if (error) {
          throw error;
        }

        setTools(data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "データの取得に失敗しました");
      } finally {
        setLoading(false);
      }
    }

    fetchTools();
  }, []);

  return { tools, loading, error };
}

// ============================================
// Component: Loading Spinner
// ============================================
function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div
        className="w-10 h-10 border-2 border-gray-300 border-t-gray-900 animate-spin mb-4"
        style={{ borderRadius: "50%" }}
      />
      <p className="text-gray-500 text-sm">Loading...</p>
    </div>
  );
}

// ============================================
// Component: Error Message
// ============================================
function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <p className="text-red-500 text-sm mb-2">エラーが発生しました</p>
      <p className="text-gray-500 text-xs">{message}</p>
    </div>
  );
}

// ============================================
// Component: Empty State
// ============================================
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <p className="text-gray-500 text-sm">ツールが登録されていません</p>
    </div>
  );
}

// ============================================
// Component: Detail Modal
// ============================================
function DetailModal({
  tool,
  onClose,
}: {
  tool: Tool;
  onClose: () => void;
}) {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEsc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  // YouTube URL to embed URL converter
  const getYouTubeEmbedUrl = (url: string) => {
    if (!url) return null;
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&]+)/);
    return match ? `https://www.youtube.com/embed/${match[1]}` : null;
  };

  const embedUrl = getYouTubeEmbedUrl(tool.video_url);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" />

      {/* Modal Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 hover:bg-gray-100 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5 text-gray-600" />
        </button>

        {/* Video or Image */}
        {embedUrl ? (
          <div className="relative w-full aspect-video overflow-hidden">
            <iframe
              src={embedUrl}
              title={tool.title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="relative w-full aspect-video overflow-hidden">
            <img
              src={tool.image_url}
              alt={tool.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Content */}
        <div className="p-6 md:p-8 space-y-4">
          {/* Title & Price */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <h2 className="text-2xl font-semibold text-gray-900">
              {tool.title}
            </h2>
            {tool.price && (
              <span className="text-lg font-medium text-gray-900">
                {tool.price}
              </span>
            )}
          </div>

          {/* Detail Content */}
          {tool.detail_content ? (
            <div
              className="prose-content text-gray-600 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: tool.detail_content }}
            />
          ) : (
            <p className="text-gray-600 leading-relaxed">{tool.description}</p>
          )}

          {/* CTA Button */}
          {tool.button_url && (
            <a
              href={tool.button_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 text-white font-medium hover:bg-gray-800 transition-colors"
            >
              {tool.button_text || "詳細を見る"}
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ============================================
// Component: Tool Card (Shared)
// ============================================
function ToolCard({
  tool,
  onClick,
  className = "",
}: {
  tool: Tool;
  onClick: () => void;
  className?: string;
}) {
  return (
    <motion.div
      className={`bg-white border border-gray-200 cursor-pointer overflow-hidden group hover:border-gray-300 transition-colors ${className}`}
      onClick={onClick}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
    >
      {/* Image */}
      <div className="relative aspect-video overflow-hidden">
        <img
          src={tool.image_url}
          alt={tool.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {/* Price Badge */}
        {tool.price && (
          <div className="absolute top-3 right-3 bg-white/95 px-3 py-1 text-sm font-medium text-gray-900">
            {tool.price}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-2">
        <h3 className="text-lg font-semibold text-gray-900 group-hover:text-gray-700 transition-colors">
          {tool.title}
        </h3>
        <p className="text-sm text-gray-500 line-clamp-2">{tool.description}</p>
      </div>
    </motion.div>
  );
}

// ============================================
// Component: Desktop Carousel (Infinite Loop)
// ============================================
function DesktopCarousel({
  tools,
  onSelect,
}: {
  tools: Tool[];
  onSelect: (tool: Tool) => void;
}) {
  // Use a virtual index that can go infinitely in both directions
  const [virtualIndex, setVirtualIndex] = useState(0);
  const length = tools.length;

  // Convert virtual index to actual array index using modulo
  const getActualIndex = useCallback(
    (vIndex: number) => {
      return ((vIndex % length) + length) % length;
    },
    [length]
  );

  const handlePrev = useCallback(() => {
    setVirtualIndex((prev) => prev - 1);
  }, []);

  const handleNext = useCallback(() => {
    setVirtualIndex((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlePrev, handleNext]);

  // Mouse wheel scroll handler
  const handleWheel = useCallback(
    (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        if (e.deltaX > 20) handleNext();
        if (e.deltaX < -20) handlePrev();
      } else {
        if (e.deltaY > 20) handleNext();
        if (e.deltaY < -20) handlePrev();
      }
    },
    [handleNext, handlePrev]
  );

  useEffect(() => {
    const container = document.getElementById("carousel-container");
    if (container) {
      let timeout: NodeJS.Timeout;
      const throttledWheel = (e: WheelEvent) => {
        e.preventDefault();
        if (!timeout) {
          handleWheel(e);
          timeout = setTimeout(() => {
            timeout = undefined as unknown as NodeJS.Timeout;
          }, 250);
        }
      };
      container.addEventListener("wheel", throttledWheel, { passive: false });
      return () => container.removeEventListener("wheel", throttledWheel);
    }
  }, [handleWheel]);

  if (tools.length === 0) {
    return <EmptyState />;
  }

  // Generate visible slides: positions from -2 to +2 relative to current
  const visiblePositions = [-2, -1, 0, 1, 2];

  return (
    <div id="carousel-container" className="relative w-full h-[520px] flex items-center justify-center perspective-container overflow-hidden">
      {/* Navigation Buttons */}
      <button
        onClick={handlePrev}
        className="absolute left-4 md:left-8 z-30 w-12 h-12 flex items-center justify-center bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors"
        style={{ borderRadius: "50%" }}
        aria-label="Previous"
      >
        <ChevronLeft className="w-6 h-6 text-gray-600" />
      </button>
      <button
        onClick={handleNext}
        className="absolute right-4 md:right-8 z-30 w-12 h-12 flex items-center justify-center bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors"
        style={{ borderRadius: "50%" }}
        aria-label="Next"
      >
        <ChevronRight className="w-6 h-6 text-gray-600" />
      </button>

      {/* Cards - Infinite Loop */}
      <div className="relative w-full h-full flex items-center justify-center">
        {visiblePositions.map((offset) => {
          const actualIndex = getActualIndex(virtualIndex + offset);
          const tool = tools[actualIndex];
          const absOffset = Math.abs(offset);

          const xOffset = offset * 380;
          const zOffset = -absOffset * 180;
          const rotateY = offset * -25;
          const scale = 1 - absOffset * 0.15;
          const opacity = 1 - absOffset * 0.35;

          return (
            <motion.div
              key={`${virtualIndex + offset}-${tool.id}`}
              className="absolute w-[580px]"
              initial={false}
              animate={{
                x: xOffset,
                z: zOffset,
                rotateY: rotateY,
                scale: scale,
                opacity: opacity,
              }}
              transition={{
                type: "spring",
                stiffness: 300,
                damping: 30,
              }}
              style={{
                zIndex: 10 - absOffset,
                transformStyle: "preserve-3d",
              }}
            >
              <ToolCard tool={tool} onClick={() => onSelect(tool)} />
            </motion.div>
          );
        })}
      </div>

      {/* Indicator Dots */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        {tools.map((_, index) => {
          const currentActualIndex = getActualIndex(virtualIndex);
          return (
            <button
              key={index}
              onClick={() => {
                // Calculate the shortest path to the target index
                const currentIdx = getActualIndex(virtualIndex);
                let diff = index - currentIdx;
                // Find shortest path (could go forward or backward)
                if (diff > length / 2) diff -= length;
                if (diff < -length / 2) diff += length;
                setVirtualIndex((prev) => prev + diff);
              }}
              className={`h-2 transition-all ${
                index === currentActualIndex
                  ? "bg-gray-900 w-6"
                  : "bg-gray-300 w-2 hover:bg-gray-400"
              }`}
              style={{ borderRadius: "1px" }}
              aria-label={`Go to slide ${index + 1}`}
            />
          );
        })}
      </div>
    </div>
  );
}

// ============================================
// Component: Mobile Swipe Card
// ============================================
function SwipeCard({
  tool,
  onSwipe,
  onSelect,
  isTop,
}: {
  tool: Tool;
  onSwipe: (direction: "left" | "right") => void;
  onSelect: () => void;
  isTop: boolean;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 0, 300], [-15, 0, 15]);
  const opacity = useTransform(x, [-300, -100, 0, 100, 300], [0, 1, 1, 1, 0]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    const threshold = 100;
    if (info.offset.x > threshold) {
      onSwipe("right");
    } else if (info.offset.x < -threshold) {
      onSwipe("left");
    }
  };

  if (!isTop) {
    return (
      <motion.div
        className="absolute inset-0 bg-white border border-gray-200 overflow-hidden"
        style={{ scale: 0.95, y: 16 }}
      >
        <img
          src={tool.image_url}
          alt={tool.title}
          className="w-full h-full object-cover opacity-60"
        />
      </motion.div>
    );
  }

  return (
    <motion.div
      className="absolute inset-0 cursor-grab active:cursor-grabbing touch-none"
      style={{ x, rotate, opacity }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      onDragEnd={handleDragEnd}
    >
      <div className="w-full h-full bg-white border border-gray-200 overflow-hidden">
        {/* Image */}
        <div className="relative w-full h-3/5 overflow-hidden" onClick={onSelect}>
          <img
            src={tool.image_url}
            alt={tool.title}
            className="w-full h-full object-cover"
          />
          {/* Price Badge */}
          {tool.price && (
            <div className="absolute top-4 right-4 bg-white/95 px-3 py-1 text-sm font-medium text-gray-900">
              {tool.price}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-5 space-y-2" onClick={onSelect}>
          <h3 className="text-xl font-semibold text-gray-900">{tool.title}</h3>
          <p className="text-gray-500 text-sm line-clamp-2">{tool.description}</p>
          <p className="text-xs text-gray-400 pt-2">タップして詳細を見る</p>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================
// Component: Mobile Swipe UI
// ============================================
function MobileSwipe({
  tools,
  onSelect,
}: {
  tools: Tool[];
  onSelect: (tool: Tool) => void;
}) {
  const [cards, setCards] = useState<Tool[]>([]);
  const [swipedCount, setSwipedCount] = useState(0);

  useEffect(() => {
    setCards([...tools].reverse());
  }, [tools]);

  const handleSwipe = useCallback(() => {
    setCards((prev) => prev.slice(0, -1));
    setSwipedCount((prev) => prev + 1);
  }, []);

  const resetCards = () => {
    setCards([...tools].reverse());
    setSwipedCount(0);
  };

  if (tools.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="relative w-full h-[calc(100vh-180px)] min-h-[480px] max-h-[640px] px-4">
      {/* Progress */}
      <div className="absolute top-0 left-4 right-4 h-0.5 bg-gray-200">
        <motion.div
          className="h-full bg-gray-900"
          initial={{ width: 0 }}
          animate={{ width: `${(swipedCount / tools.length) * 100}%` }}
        />
      </div>

      {/* Cards Stack */}
      <div className="relative w-full h-full pt-4">
        {cards.length > 0 ? (
          cards.slice(-2).map((tool, index) => (
            <SwipeCard
              key={tool.id}
              tool={tool}
              onSwipe={handleSwipe}
              onSelect={() => onSelect(tool)}
              isTop={index === cards.slice(-2).length - 1}
            />
          ))
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-white border border-gray-200"
          >
            <p className="text-gray-900 font-medium mb-2">全てのツールを確認しました</p>
            <p className="text-gray-500 text-sm mb-6">もう一度見ますか？</p>
            <button
              onClick={resetCards}
              className="px-6 py-2 bg-gray-900 text-white font-medium hover:bg-gray-800 transition-colors"
            >
              最初から見る
            </button>
          </motion.div>
        )}
      </div>

      {/* Swipe Hints */}
      {cards.length > 0 && (
        <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-8 text-gray-400 text-xs">
          <div className="flex items-center gap-1">
            <ChevronLeft className="w-4 h-4" />
            <span>スキップ</span>
          </div>
          <div className="flex items-center gap-1">
            <span>お気に入り</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// Component: Header
// ============================================
function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-40 header-minimal">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-center">
        <Image
          src={logoImage}
          alt="Webdeeejanaika"
          height={36}
          className="h-9 w-auto"
        />
      </div>
    </header>
  );
}

// ============================================
// Component: Hero Section
// ============================================
function Hero() {
  return (
    <section className="pt-20 pb-4 md:pt-24 md:pb-6 px-4 text-center">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-2xl md:text-4xl lg:text-5xl font-semibold text-gray-900 mb-2 md:mb-3 tracking-tight">
          Webデザイナーの時給を2倍にするツール
        </h1>
        <p className="text-gray-500 max-w-2xl mx-auto text-sm md:text-base mb-5">
          WEBでええいじゃないか
        </p>
        <a
          href="https://webdeeejanaika.net/contact-form/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-gray-600 border border-gray-300 hover:border-gray-400 hover:text-gray-900 transition-colors"
        >
          お問い合わせ
          <ArrowRight className="w-4 h-4" />
        </a>
      </motion.div>
    </section>
  );
}

// ============================================
// Main Page Component
// ============================================
export default function HomePage() {
  const { tools, loading, error } = useTools();
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gray-300 border-t-gray-900 animate-spin" style={{ borderRadius: "50%" }} />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-white">
      <Header />
      <Hero />

      {/* Gallery Section */}
      <section className="relative pb-8">
        {loading ? (
          <LoadingSpinner />
        ) : error ? (
          <ErrorMessage message={error} />
        ) : isDesktop ? (
          <DesktopCarousel tools={tools} onSelect={setSelectedTool} />
        ) : (
          <MobileSwipe tools={tools} onSelect={setSelectedTool} />
        )}
      </section>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedTool && (
          <DetailModal
            tool={selectedTool}
            onClose={() => setSelectedTool(null)}
          />
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="py-6 text-center text-sm text-gray-400 border-t border-gray-100">
        <p>&copy; Webdeeejanaika. All Rights Reserved.</p>
      </footer>
    </main>
  );
}
