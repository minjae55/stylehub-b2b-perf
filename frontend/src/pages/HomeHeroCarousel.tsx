import {useEffect, useState} from "react";
import {Link} from "react-router";
import {ArrowRight, ChevronLeft, ChevronRight, Pause, Play} from "lucide-react";
import "./home-hero-carousel.css";

const slides = [
    {
        image: "/images/hero-fashion-business.webp",
        label: "STYLEHUB COLLECTION",
        title: <>패션 비즈니스의<br/>시작과 성장을 함께하는 <em>StyleHub</em></>,
        description: "도매 상품의 단가와 MOQ를 비교하고 소싱부터 거래까지 이어가세요.",
        action: "도매 상품 보기",
        to: "/products",
    },
    {
        image: "/images/hero-collection-rack.webp",
        label: "NEW COLLECTION",
        title: <>새로운 시즌의<br/>도매 상품을 만나보세요</>,
        description: "새로 입고된 패션 상품을 살펴보고 거래 조건을 비교하세요.",
        action: "상품 둘러보기",
        to: "/products",
    },
    {
        image: "/images/hero-sourcing-still-life.webp",
        label: "SOURCING FOR BUSINESS",
        title: <>원하는 상품을<br/>직접 요청하세요</>,
        description: "구매 조건을 작성하고 공급사의 견적을 받아보세요.",
        action: "소싱 요청하기",
        to: "/buyer/sourcing-request",
    },
];

const slideDuration = 5000;

export function HomeHeroCarousel() {
    const [active, setActive] = useState(0);
    const [requested, setRequested] = useState(0);
    const [enabled, setEnabled] = useState<number[]>([0]);
    const [loaded, setLoaded] = useState<number[]>([]);
    const [paused, setPaused] = useState(false);
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(false);

    useEffect(() => {
        const media = window.matchMedia("(prefers-reduced-motion: reduce)");
        const updateMotion = () => setReducedMotion(media.matches);
        const updateVisibility = () => setHidden(document.hidden);
        updateMotion();
        updateVisibility();
        media.addEventListener("change", updateMotion);
        document.addEventListener("visibilitychange", updateVisibility);
        return () => {
            media.removeEventListener("change", updateMotion);
            document.removeEventListener("visibilitychange", updateVisibility);
        };
    }, []);

    useEffect(() => {
        if (loaded.includes(requested)) setActive(requested);
    }, [loaded, requested]);

    useEffect(() => {
        if (!loaded.includes(active)) return;
        const next = (active + 1) % slides.length;
        setEnabled(previous => previous.includes(next) ? previous : [...previous, next]);
    }, [active, loaded]);

    const playing = !paused && !hovered && !focused && !hidden && !reducedMotion;

    useEffect(() => {
        if (!playing || !loaded.includes(active) || requested !== active) return;
        const timer = window.setTimeout(() => {
            const next = (active + 1) % slides.length;
            setEnabled(previous => previous.includes(next) ? previous : [...previous, next]);
            setRequested(next);
        }, slideDuration);
        return () => window.clearTimeout(timer);
    }, [active, loaded, playing, requested]);

    const move = (direction: number) => {
        const next = (requested + direction + slides.length) % slides.length;
        setEnabled(previous => previous.includes(next) ? previous : [...previous, next]);
        setRequested(next);
    };

    const markLoaded = (index: number) => {
        setLoaded(previous => previous.includes(index) ? previous : [...previous, index]);
    };

    return (
        <section
            className="home-hero"
            aria-label="StyleHub 주요 소식"
            aria-roledescription="캐러셀"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setFocused(true)}
            onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
            }}
        >
            <div aria-live={playing ? "off" : "polite"} className="home-hero-slides">
                {slides.map((slide, index) => (
                    <div
                        key={slide.image}
                        className={`home-hero-slide ${active === index ? "is-active" : ""}`}
                        aria-hidden={active !== index}
                        role="group"
                        aria-roledescription="슬라이드"
                        aria-label={`${index + 1} / ${slides.length}`}
                    >
                        {enabled.includes(index) && (
                            <img
                                className="home-hero-photo"
                                src={slide.image}
                                alt=""
                                fetchPriority={index === 0 ? "high" : "low"}
                                decoding="async"
                                onLoad={() => markLoaded(index)}
                                onError={() => markLoaded(index)}
                            />
                        )}
                        <div className="home-hero-shade" aria-hidden="true"/>
                        <div className="home-hero-copy">
                            <p className="home-hero-label">{slide.label}</p>
                            <h1>{slide.title}</h1>
                            <p className="home-hero-description">{slide.description}</p>
                            <Link to={slide.to} tabIndex={active === index ? 0 : -1} className="home-hero-link">
                                {slide.action} <ArrowRight size={16}/>
                            </Link>
                        </div>
                    </div>
                ))}
            </div>
            <div className="home-hero-controls">
                <button type="button" onClick={() => move(-1)} aria-label="이전 배너"><ChevronLeft size={17}/></button>
                <span aria-label={`현재 ${active + 1}번째 배너, 전체 ${slides.length}개`}>{active + 1} / {slides.length}</span>
                <button type="button" onClick={() => move(1)} aria-label="다음 배너"><ChevronRight size={17}/></button>
                <button
                    type="button"
                    onClick={() => setPaused(value => !value)}
                    disabled={reducedMotion}
                    aria-label={paused ? "자동 전환 시작" : "자동 전환 일시 정지"}
                    title={reducedMotion ? "기기의 동작 줄이기 설정이 적용되었습니다" : undefined}
                >
                    {paused || reducedMotion ? <Play size={14}/> : <Pause size={14}/>}
                </button>
            </div>
        </section>
    );
}
