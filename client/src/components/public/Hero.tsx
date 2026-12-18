import hero640Avif from "../../assets/hero/hero-640.avif";
import hero960Avif from "../../assets/hero/hero-960.avif";
import hero1280Avif from "../../assets/hero/hero-1280.avif";
import hero1672Avif from "../../assets/hero/hero-1672.avif";
import hero640Webp from "../../assets/hero/hero-640.webp";
import hero960Webp from "../../assets/hero/hero-960.webp";
import hero1280Webp from "../../assets/hero/hero-1280.webp";
import hero1672Webp from "../../assets/hero/hero-1672.webp";

const AVIF_SRCSET = [
  `${hero640Avif} 640w`,
  `${hero960Avif} 960w`,
  `${hero1280Avif} 1280w`,
  `${hero1672Avif} 1672w`,
].join(", ");

const WEBP_SRCSET = [
  `${hero640Webp} 640w`,
  `${hero960Webp} 960w`,
  `${hero1280Webp} 1280w`,
  `${hero1672Webp} 1672w`,
].join(", ");

// Landing hero: full-bleed decorative photo behind the page title. The image
// is the LCP element, so it is eager (no loading="lazy"), marked
// fetchpriority="high", sized via srcset/sizes and served as AVIF (WebP and a
// 1280w WebP fallback). It is decorative (alt=""): object-cover + object
// position "center 60%" keeps the pothole and sunset in frame, while
// .hero-scrim (left black gradient + 40% dark layer + bottom gradient on
// mobile) keeps the white text and orange accent above AA even over pure
// white, in both themes.
const HERO_WIDTH = 1672;
const HERO_HEIGHT = 941;

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-canvas">
      <picture>
        <source type="image/avif" srcSet={AVIF_SRCSET} sizes="100vw" />
        <source type="image/webp" srcSet={WEBP_SRCSET} sizes="100vw" />
        <img
          src={hero1280Webp}
          alt=""
          width={HERO_WIDTH}
          height={HERO_HEIGHT}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_60%]"
        />
      </picture>
      <div aria-hidden="true" className="hero-scrim absolute inset-0 -z-10" />

      <div className="mx-auto flex min-h-[24rem] w-full max-w-page flex-col justify-end px-4 pt-14 pb-7 sm:min-h-[28rem] sm:px-6 sm:pt-20 sm:pb-10 lg:min-h-[32rem] lg:justify-center lg:pt-20 lg:pb-14">
        <div className="max-w-2xl">
          <h1
            id="hero-title"
            className="font-display text-display text-balance text-hero-foreground"
          >
            Juntos por uma Dourados com <span className="text-hero-accent">ruas melhores!</span>
          </h1>
          <p className="mt-4 max-w-lg text-lead text-pretty text-hero-muted">
            Registro público de buracos e danos nas ruas de Dourados. Todo reporte é verificado pela moderação, fica visivel para a comunidade e ajuda a cobrar ação da prefeitura
          </p>
        </div>
      </div>
    </section>
  );
}
